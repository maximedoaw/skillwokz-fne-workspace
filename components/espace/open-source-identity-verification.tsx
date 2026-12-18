"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
  VideoOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type {
  LocalBiometricChallenge,
  LocalBiometricEvaluation,
} from "@/lib/skillwokz-identify";

type CaptureStep = "center" | "first-direction" | "opposite-direction";
type Captures = Partial<Record<"center" | "left" | "right", Blob>>;

type Props = {
  enabled: boolean;
  unavailableReason: "disabled" | "models_missing" | "configuration" | null;
};

const captureSteps: CaptureStep[] = [
  "center",
  "first-direction",
  "opposite-direction",
];

export function OpenSourceIdentityVerification({
  enabled,
  unavailableReason,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [document, setDocument] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [consentAt, setConsentAt] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [challenge, setChallenge] = useState<LocalBiometricChallenge | null>(
    null,
  );
  const [step, setStep] = useState<CaptureStep | null>(null);
  const [captures, setCaptures] = useState<Captures>({});
  const [stage, setStage] = useState<
    "idle" | "starting" | "capturing" | "ready" | "evaluating" | "completed"
  >("idle");
  const [result, setResult] = useState<LocalBiometricEvaluation | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      void videoRef.current.play().catch(() => {
        setMessage("La caméra est active, mais l’aperçu ne peut pas démarrer.");
      });
    }

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [stream]);

  const firstDirection = challenge?.firstDirection ?? "left";
  const oppositeDirection = firstDirection === "left" ? "right" : "left";
  const instruction =
    step === "center"
      ? "Regarde droit vers la caméra."
      : step === "first-direction"
        ? `Tourne doucement la tête vers ta ${firstDirection === "left" ? "gauche" : "droite"}.`
        : step === "opposite-direction"
          ? `Tourne doucement la tête vers ta ${oppositeDirection === "left" ? "gauche" : "droite"}.`
          : null;

  async function beginCapture() {
    if (!document || !consent || !enabled || stage === "starting") {
      return;
    }

    setStage("starting");
    setMessage("Préparation du défi de mouvement…");
    setResult(null);
    setCaptures({});
    setChallenge(null);

    try {
      const challengeResponse = await fetch(
        "/api/identify/local-biometric/challenge",
        { cache: "no-store" },
      );
      const challengeData = (await challengeResponse.json()) as
        | LocalBiometricChallenge
        | { error?: string };
      if (!challengeResponse.ok || !("token" in challengeData)) {
        throw new Error(
          "error" in challengeData
            ? challengeData.error
            : "Le défi de capture n’a pas pu être préparé.",
        );
      }

      const cameraStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setChallenge(challengeData);
      setStream(cameraStream);
      setStep(captureSteps[0]);
      setStage("capturing");
      setMessage(null);
    } catch (error) {
      setStage("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’accéder à la caméra. Vérifie les autorisations du navigateur.",
      );
    }
  }

  async function captureFrame() {
    const video = videoRef.current;
    if (!video || !step || video.videoWidth === 0 || video.videoHeight === 0) {
      setMessage("La caméra n’est pas encore prête. Réessaie dans un instant.");
      return;
    }

    try {
      const blob = await captureVideoFrame(video);
      const captureKey =
        step === "first-direction"
          ? firstDirection
          : step === "opposite-direction"
            ? oppositeDirection
            : "center";
      const updatedCaptures = { ...captures, [captureKey]: blob };
      setCaptures(updatedCaptures);

      const currentIndex = captureSteps.indexOf(step);
      const nextStep = captureSteps[currentIndex + 1];
      if (nextStep) {
        setStep(nextStep);
        return;
      }

      stopCamera();
      setStep(null);
      setStage("ready");
      setMessage("Les trois captures sont prêtes pour l’analyse locale.");
    } catch {
      setMessage("La capture de l’image a échoué. Réessaie.");
    }
  }

  async function evaluateCapture() {
    if (
      !document ||
      !challenge ||
      !captures.center ||
      !captures.left ||
      !captures.right ||
      !consent ||
      !consentAt
    ) {
      return;
    }

    setStage("evaluating");
    setMessage("Comparaison des visages et analyse du défi…");
    try {
      const formData = new FormData();
      formData.set("document", document, document.name);
      formData.set("centerFrame", captures.center, "center.jpg");
      formData.set("leftFrame", captures.left, "left.jpg");
      formData.set("rightFrame", captures.right, "right.jpg");
      formData.set("challengeToken", challenge.token);
      formData.set("firstDirection", challenge.firstDirection);
      formData.set("consentGrantedAt", consentAt);

      const response = await fetch(
        "/api/identify/local-biometric/evaluation",
        { method: "POST", body: formData, cache: "no-store" },
      );
      const body = (await response.json()) as
        | LocalBiometricEvaluation
        | { error?: string };
      if (!response.ok || !("faceSimilarity" in body)) {
        throw new Error(
          "error" in body
            ? body.error
            : "L’analyse des captures a échoué.",
        );
      }

      setResult(body);
      setStage("completed");
      setMessage(
        "Analyse terminée. Ce prototype ne prend aucune décision sur ton dossier.",
      );
    } catch (error) {
      setStage("ready");
      setMessage(
        error instanceof Error
          ? error.message
          : "Le service local de vérification est indisponible.",
      );
    }
  }

  function stopCamera() {
    stream?.getTracks().forEach((track) => track.stop());
    setStream(null);
  }

  function resetCapture() {
    stopCamera();
    setChallenge(null);
    setStep(null);
    setCaptures({});
    setResult(null);
    setStage("idle");
    setMessage(null);
  }

  return (
    <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
      <CardHeader className="flex flex-row items-start gap-3 px-4 pt-5 sm:px-6 sm:pt-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#edfaf1] text-[#087a49]">
          <ShieldCheck size={21} aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <CardTitle className="text-lg font-semibold text-[#22372a]">
            Prototype : comparaison du visage et présence
          </CardTitle>
          <p className="text-sm leading-5 text-[#657168]">
            Un modèle open source compare le portrait de ta CNI à une capture,
            puis un défi aléatoire demande deux mouvements de tête.
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 pt-4 sm:p-6 sm:pt-4">
        <StatusMessage tone="warning">
          Version expérimentale réservée au développement. Le défi de mouvement
          n’est pas un système certifié anti-usurpation et peut être trompé par
          une vidéo préparée. Le résultat est seulement un signal à examiner par
          un agent FNE : aucune validation ni aucun rejet automatique.
        </StatusMessage>

        <div className="rounded-md border border-[#e4e6df] bg-[#f7f7f3] p-4 text-sm leading-6 text-[#4f5c53]">
          Les fichiers sont envoyés à l’API SkillWokz configurée pour
          l’évaluation et traités le temps de la requête. Aucun enregistrement
          métier n’est créé, mais des buffers temporaires peuvent être utilisés.
          N’utilise que des images de test ou des images pour lesquelles tu as
          un consentement explicite. L’accès à la caméra ne démarre qu’après
          ton accord.
        </div>

        {!enabled ? (
          <StatusMessage>
            {unavailableReason === "models_missing"
              ? "Les modèles open source ne sont pas installés dans l’API. Consulte le README de la plateforme pour les télécharger."
              : unavailableReason === "configuration"
                ? "Configure le prototype dans les deux API de développement avant de commencer."
                : "Le prototype est désactivé. Il doit être activé explicitement dans les environnements de développement FNE et SkillWokz."}
          </StatusMessage>
        ) : (
          <>
            <label className="grid gap-2 text-sm font-medium text-[#36463a]">
              Image de la CNI (recto)
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"
                onChange={(event) => {
                  setDocument(event.currentTarget.files?.[0] ?? null);
                  resetCapture();
                }}
                disabled={stage === "starting" || stage === "capturing" || stage === "evaluating"}
                className="min-h-11 rounded-md border border-[#dce2dc] bg-white p-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-[#edfaf1] file:px-3 file:py-1.5 file:font-semibold file:text-[#087a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
              />
              <span className="font-normal text-[#657168]">
                JPG, PNG ou PDF, 8 Mo maximum. Seule la première page d’un PDF
                est analysée.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#dce2dc] p-4 text-sm leading-6 text-[#36463a]">
              <Checkbox
                checked={consent}
                onCheckedChange={(checked) => {
                  const granted = checked === true;
                  setConsent(granted);
                  setConsentAt(granted ? new Date().toISOString() : null);
                }}
                disabled={stage === "starting" || stage === "capturing" || stage === "evaluating"}
                className="mt-1"
              />
              <span>
                J’accepte que l’image de ma CNI et les captures de mon visage
                soient traitées temporairement par le prototype SkillWokz pour
                cette comparaison. Je comprends que ce contrôle expérimental ne
                garantit pas l’identité ni la présence réelle.
              </span>
            </label>

            {stage === "capturing" ? (
              <div className="space-y-3 rounded-md border border-[#dce2dc] bg-[#f7f7f3] p-3">
                <p className="text-sm font-semibold text-[#26392d]">
                  Capture {captureSteps.indexOf(step ?? "center") + 1} sur 3
                </p>
                <p className="text-sm text-[#4f5c53]">{instruction}</p>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  aria-label="Aperçu de la caméra"
                  className="mx-auto max-h-80 w-full rounded-md bg-black object-contain"
                />
                <Button
                  type="button"
                  onClick={captureFrame}
                  className="min-h-11 w-full rounded-md bg-[#087a49] text-white hover:bg-[#06663d]"
                >
                  <Camera aria-hidden="true" />
                  Capturer
                </Button>
              </div>
            ) : null}

            {stage === "ready" ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={evaluateCapture}
                  className="min-h-11 w-full rounded-md bg-[#087a49] text-white hover:bg-[#06663d] sm:w-auto"
                >
                  Analyser les captures
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetCapture}
                  className="min-h-11 w-full sm:w-auto"
                >
                  Recommencer le défi
                </Button>
              </div>
            ) : null}

            {stage === "completed" ? (
              <div className="space-y-3 rounded-md border border-[#dce2dc] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#285c39]">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  Résultat technique (non décisionnel)
                </div>
                <dl className="grid gap-2 text-sm text-[#4f5c53] sm:grid-cols-2">
                  <div>
                    <dt className="font-medium">Similarité faciale</dt>
                    <dd>
                      {result?.faceSimilarity.toFixed(3)} · seuil configuré{" "}
                      {result?.configuredThreshold.toFixed(3)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Signal de comparaison</dt>
                    <dd>
                      {result?.faceMatchSignal
                        ? "Similarité au-dessus du seuil"
                        : "Similarité sous le seuil"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Défi de mouvement</dt>
                    <dd>
                      {result?.movementChallengePassed
                        ? "Mouvements détectés"
                        : "Signal insuffisant"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Décision automatique</dt>
                    <dd>Aucune · revue humaine nécessaire</dd>
                  </div>
                </dl>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetCapture}
                  className="min-h-11"
                >
                  Tester une nouvelle capture
                </Button>
              </div>
            ) : null}

            {message ? (
              <StatusMessage
                tone={stage === "completed" ? "success" : "neutral"}
              >
                {stage === "starting" || stage === "evaluating" ? (
                  <LoaderCircle
                    className="mt-0.5 size-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{message}</span>
              </StatusMessage>
            ) : null}

            {stage !== "capturing" &&
            stage !== "ready" &&
            stage !== "evaluating" &&
            stage !== "completed" ? (
              <Button
                type="button"
                disabled={!document || !consent || !enabled || stage === "starting"}
                onClick={beginCapture}
                className="min-h-11 w-full rounded-md bg-[#087a49] text-white hover:bg-[#06663d] sm:w-auto"
              >
                {stage === "starting" ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <VideoOff aria-hidden="true" />
                )}
                {stage === "starting"
                  ? "Préparation…"
                  : "Démarrer le défi de présence"}
              </Button>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

async function captureVideoFrame(video: HTMLVideoElement): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas context unavailable.");
  }
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Capture failed."))),
      "image/jpeg",
      0.82,
    );
  });
}

function StatusMessage({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning";
}) {
  const toneClass =
    tone === "success"
      ? "border-[#b8dec5] bg-[#f0f8f2] text-[#285c39]"
      : tone === "warning"
        ? "border-[#ead7a6] bg-[#fff9e8] text-[#6b5422]"
        : "border-[#e4e6df] bg-[#f7f7f3] text-[#4f5c53]";

  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-md border p-3 text-sm leading-5 ${toneClass}`}
    >
      {children}
    </div>
  );
}
