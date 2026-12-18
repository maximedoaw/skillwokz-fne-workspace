"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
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
  LocalBiometricPreviewFrame,
  LocalBiometricPreviewStart,
} from "@/lib/skillwokz-identify";

type CaptureStep = "center" | "first-direction" | "opposite-direction";
type Captures = Partial<Record<"center" | "left" | "right", Blob>>;

type Props = {
  enabled: boolean;
  unavailableReason: "disabled" | "models_missing" | "configuration" | null;
};

const maxIdentityDocumentBytes = 8 * 1024 * 1024;
const maxComparisonPhotoBytes = 2 * 1024 * 1024;
const allowedIdentityDocumentTypes = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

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
  const captureFrameRef = useRef<() => Promise<void>>(async () => undefined);
  const comparisonPhotoInputRef = useRef<HTMLInputElement>(null);
  const previewCleanupTimeoutRef = useRef(new Map<string, number>());
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [identityDocumentPreviewUrl, setIdentityDocumentPreviewUrl] = useState<
    string | null
  >(null);
  const [comparisonPhoto, setComparisonPhoto] = useState<File | null>(null);
  const [comparisonPhotoPreviewUrl, setComparisonPhotoPreviewUrl] = useState<
    string | null
  >(null);
  const [photoConsentAt, setPhotoConsentAt] = useState<string | null>(null);
  const [photoComparison, setPhotoComparison] =
    useState<LocalBiometricPreviewFrame | null>(null);
  const [isComparingPhoto, setIsComparingPhoto] = useState(false);
  const [photoComparisonError, setPhotoComparisonError] = useState<
    string | null
  >(null);
  const [consent, setConsent] = useState(false);
  const [consentAt, setConsentAt] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [previewStarted, setPreviewStarted] = useState(false);
  const [referenceFacePreview, setReferenceFacePreview] = useState<
    string | null
  >(null);
  const [livePreview, setLivePreview] =
    useState<LocalBiometricPreviewFrame | null>(null);
  const [challenge, setChallenge] = useState<LocalBiometricChallenge | null>(
    null,
  );
  const [step, setStep] = useState<CaptureStep | null>(null);
  const [captureCountdown, setCaptureCountdown] = useState(3);
  const [captures, setCaptures] = useState<Captures>({});
  const [stage, setStage] = useState<
    "idle" | "starting" | "prepared" | "capturing" | "evaluating" | "completed"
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

  useEffect(() => {
    return () => {
      if (identityDocumentPreviewUrl) {
        URL.revokeObjectURL(identityDocumentPreviewUrl);
      }
    };
  }, [identityDocumentPreviewUrl]);

  useEffect(() => {
    return () => {
      if (comparisonPhotoPreviewUrl) {
        URL.revokeObjectURL(comparisonPhotoPreviewUrl);
      }
    };
  }, [comparisonPhotoPreviewUrl]);

  useEffect(() => {
    if (stage !== "capturing" || !step) {
      return;
    }

    const countdownInterval = window.setInterval(() => {
      setCaptureCountdown((countdown) => Math.max(1, countdown - 1));
    }, 1000);
    const captureTimeout = window.setTimeout(() => {
      void captureFrameRef.current();
    }, 3000);

    return () => {
      window.clearInterval(countdownInterval);
      window.clearTimeout(captureTimeout);
    };
  }, [stage, step]);

  useEffect(() => {
    if (!previewStarted || !challenge || !consentAt) {
      return;
    }

    let active = true;
    const compareFrames = async () => {
      while (active) {
        const video = videoRef.current;
        if (video && video.videoWidth > 0 && video.videoHeight > 0) {
          try {
            const frame = await captureVideoFrame(video);
            const formData = new FormData();
            formData.set("action", "frame");
            formData.set("frame", frame, "live-frame.jpg");
            formData.set("challengeToken", challenge.token);
            formData.set("consentGrantedAt", consentAt);

            const response = await fetch(
              "/api/identify/local-biometric/preview",
              { method: "POST", body: formData, cache: "no-store" },
            );
            const body = (await response.json()) as
              LocalBiometricPreviewFrame | { error?: string };
            if (!response.ok || !("faceDetected" in body)) {
              throw new Error(
                "error" in body
                  ? body.error
                  : "L’analyse en direct n’a pas abouti.",
              );
            }
            if (active) {
              setLivePreview(body);
              setMessage(null);
            }
          } catch (error) {
            if (active) {
              setMessage(
                error instanceof Error
                  ? error.message
                  : "L’analyse en direct est momentanément indisponible.",
              );
            }
          }
        }

        await new Promise((resolve) => window.setTimeout(resolve, 1200));
      }
    };

    void compareFrames();
    return () => {
      active = false;
    };
  }, [previewStarted, challenge, consentAt]);

  useEffect(() => {
    if (!challenge || !referenceFacePreview) {
      return;
    }

    const cleanupTimeouts = previewCleanupTimeoutRef.current;
    const existingTimeout = cleanupTimeouts.get(challenge.token);
    if (existingTimeout !== undefined) {
      window.clearTimeout(existingTimeout);
      cleanupTimeouts.delete(challenge.token);
    }

    return () => {
      const token = challenge.token;
      const timeout = window.setTimeout(() => {
        cleanupTimeouts.delete(token);
        const formData = new FormData();
        formData.set("challengeToken", token);
        void fetch("/api/identify/local-biometric/preview", {
          method: "DELETE",
          body: formData,
          cache: "no-store",
        }).catch((error: unknown) => {
          console.error("Could not stop the live identity preview.", error);
        });
      }, 1000);
      cleanupTimeouts.set(token, timeout);
    };
  }, [challenge, referenceFacePreview]);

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

  async function prepareReference() {
    if (!identityDocument || !consent || !enabled || stage === "starting") {
      return;
    }

    setStage("starting");
    setMessage("Extraction du portrait de référence…");
    setResult(null);
    setCaptures({});
    setChallenge(null);
    setCaptureCountdown(3);
    setReferenceFacePreview(null);
    setLivePreview(null);
    setPhotoComparison(null);
    setPhotoComparisonError(null);
    stopCamera();

    try {
      const challengeResponse = await fetch(
        "/api/identify/local-biometric/challenge",
        { cache: "no-store" },
      );
      const challengeData = (await challengeResponse.json()) as
        LocalBiometricChallenge | { error?: string };
      if (!challengeResponse.ok || !("token" in challengeData)) {
        throw new Error(
          "error" in challengeData
            ? challengeData.error
            : "Le défi de capture n’a pas pu être préparé.",
        );
      }

      const previewForm = new FormData();
      previewForm.set("action", "start");
      previewForm.set("document", identityDocument, identityDocument.name);
      previewForm.set("challengeToken", challengeData.token);
      previewForm.set("consentGrantedAt", consentAt ?? "");
      const previewResponse = await fetch(
        "/api/identify/local-biometric/preview",
        { method: "POST", body: previewForm, cache: "no-store" },
      );
      const previewData = (await previewResponse.json()) as
        LocalBiometricPreviewStart | { error?: string };
      if (!previewResponse.ok || !("referenceFacePreview" in previewData)) {
        throw new Error(
          "error" in previewData
            ? previewData.error
            : "Le portrait de référence n’a pas pu être analysé.",
        );
      }
      setChallenge(challengeData);
      setReferenceFacePreview(previewData.referenceFacePreview);
      setStage("prepared");
      setMessage(
        "Portrait extrait. Tu peux tester une photo, puis lancer le défi caméra.",
      );
    } catch (error) {
      setChallenge(null);
      setStage("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’extraire le portrait de référence.",
      );
    }
  }

  async function beginCapture() {
    if (
      !identityDocument ||
      !consent ||
      !enabled ||
      !challenge ||
      !referenceFacePreview ||
      stage !== "prepared"
    ) {
      return;
    }

    setStage("starting");
    setMessage("Demande d’accès à la caméra…");
    setResult(null);
    setCaptures({});
    setCaptureCountdown(3);
    let cameraStream: MediaStream | null = null;

    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setStream(cameraStream);
      setStep(captureSteps[0]);
      setLivePreview(null);
      setPreviewStarted(true);
      setStage("capturing");
      setMessage(null);
    } catch (error) {
      cameraStream?.getTracks().forEach((track) => track.stop());
      setStream(null);
      setStep(null);
      setPreviewStarted(false);
      setStage("prepared");
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d’accéder à la caméra. Vérifie les autorisations du navigateur.",
      );
    }
  }

  async function compareUploadedPhoto() {
    if (
      !comparisonPhoto ||
      !photoConsentAt ||
      !challenge ||
      !enabled ||
      stage !== "prepared" ||
      isComparingPhoto
    ) {
      return;
    }

    setIsComparingPhoto(true);
    setPhotoComparisonError(null);
    setPhotoComparison(null);

    try {
      const formData = new FormData();
      formData.set("action", "photo");
      formData.set("photo", comparisonPhoto, comparisonPhoto.name);
      formData.set("challengeToken", challenge.token);
      formData.set("photoConsentGrantedAt", photoConsentAt);

      const response = await fetch("/api/identify/local-biometric/preview", {
        method: "POST",
        body: formData,
        cache: "no-store",
      });
      const body = (await response.json()) as
        LocalBiometricPreviewFrame | { error?: string };
      if (!response.ok || !("faceDetected" in body)) {
        throw new Error(
          "error" in body
            ? body.error
            : "La comparaison de la photo n’a pas abouti.",
        );
      }
      setPhotoComparison(body);
    } catch (error) {
      setPhotoComparisonError(
        error instanceof Error
          ? error.message
          : "La comparaison de la photo est momentanément indisponible.",
      );
    } finally {
      setIsComparingPhoto(false);
    }
  }

  async function captureFrame() {
    const video = videoRef.current;
    if (!video || !step || video.videoWidth === 0 || video.videoHeight === 0) {
      setMessage("La caméra n’est pas encore prête. Réessaie dans un instant.");
      setPreviewStarted(false);
      stopCamera();
      setStep(null);
      setStage("prepared");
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
        setCaptureCountdown(3);
        setStep(nextStep);
        return;
      }

      setPreviewStarted(false);
      stopCamera();
      setStep(null);
      setStage("evaluating");
      setMessage("Analyse finale des captures par l’API SkillWokz…");
      void evaluateCapture(updatedCaptures);
    } catch {
      setPreviewStarted(false);
      stopCamera();
      setMessage("La capture automatique a échoué. Recommence le défi.");
      setStep(null);
      setStage("prepared");
    }
  }
  captureFrameRef.current = captureFrame;

  async function evaluateCapture(captureSet: Captures) {
    if (
      !identityDocument ||
      !challenge ||
      !captureSet.center ||
      !captureSet.left ||
      !captureSet.right ||
      !consent ||
      !consentAt
    ) {
      return;
    }

    try {
      const formData = new FormData();
      formData.set("document", identityDocument, identityDocument.name);
      formData.set("centerFrame", captureSet.center, "center.jpg");
      formData.set("leftFrame", captureSet.left, "left.jpg");
      formData.set("rightFrame", captureSet.right, "right.jpg");
      formData.set("challengeToken", challenge.token);
      formData.set("firstDirection", challenge.firstDirection);
      formData.set("consentGrantedAt", consentAt);

      const response = await fetch("/api/identify/local-biometric/evaluation", {
        method: "POST",
        body: formData,
        cache: "no-store",
      });
      const body = (await response.json()) as
        LocalBiometricEvaluation | { error?: string };
      if (!response.ok || !("faceSimilarity" in body)) {
        throw new Error(
          "error" in body ? body.error : "L’analyse des captures a échoué.",
        );
      }

      setResult(body);
      setStage("completed");
      setChallenge(null);
      setMessage(
        "Analyse terminée. Ce prototype ne prend aucune décision sur ton dossier.",
      );
    } catch (error) {
      setChallenge(null);
      setReferenceFacePreview(null);
      setStage("idle");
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
    setPreviewStarted(false);
    stopCamera();
    setChallenge(null);
    setStep(null);
    setCaptures({});
    setResult(null);
    setReferenceFacePreview(null);
    setLivePreview(null);
    setComparisonPhoto(null);
    setComparisonPhotoPreviewUrl(null);
    setPhotoConsentAt(null);
    setPhotoComparison(null);
    setPhotoComparisonError(null);
    if (comparisonPhotoInputRef.current) {
      comparisonPhotoInputRef.current.value = "";
    }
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
            Prototype : comparaison faciale et défi interactif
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

        <section
          aria-labelledby="biometric-test-steps"
          className="rounded-md border border-[#dce2dc] p-4"
        >
          <h3
            id="biometric-test-steps"
            className="text-sm font-semibold text-[#26392d]"
          >
            Comment tester dans ce parcours
          </h3>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-sm leading-5 text-[#4f5c53]">
            <li>
              Choisis une image de test du recto de la CNI et vérifie son
              aperçu.
            </li>
            <li>Accepte le traitement et extrais le portrait de référence.</li>
            <li>
              Facultatif : compare une autre photo avec un consentement
              distinct.
            </li>
            <li>
              Autorise ensuite la caméra : les captures du défi s’enchaînent
              automatiquement.
            </li>
            <li>
              Observe les scores techniques; ils ne constituent pas une
              décision.
            </li>
          </ol>
          <p className="mt-2 text-xs leading-5 text-[#657168]">
            Utilise localhost ou un environnement de développement sécurisé avec
            caméra autorisée, et uniquement des données fictives ou
            explicitement consenties.
          </p>
        </section>

        <section
          aria-labelledby="biometric-safeguards"
          className="rounded-md border border-[#dce2dc] bg-[#f7f7f3] p-4"
        >
          <h3
            id="biometric-safeguards"
            className="text-sm font-semibold text-[#26392d]"
          >
            Garde-fous et limites anti-fraude
          </h3>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm leading-5 text-[#4f5c53]">
            <li>
              Le parcours exige une session authentifiée et un profil chercheur
              d’emploi complet.
            </li>
            <li>
              Le serveur signe le défi, le fait expirer après trois minutes et
              refuse son second usage dans le même processus.
            </li>
            <li>
              L’API vérifie les formats, la taille et la présence d’un seul
              visage par image.
            </li>
            <li>
              Les captures ne sont pas enregistrées dans les tables métier; le
              traitement peut utiliser des buffers temporaires.
            </li>
          </ul>
          <p className="mt-2 text-xs leading-5 text-[#657168]">
            Ces contrôles ne prouvent pas qu’une personne est présente devant la
            caméra : les images sont capturées séparément et une vidéo ou des
            images préparées peuvent tromper le défi. Le suivi anti-rejeu en
            mémoire n’est pas partagé entre plusieurs processus ou instances.
          </p>
          <p className="mt-2 border-t border-[#dce2dc] pt-2 text-xs leading-5 text-[#657168]">
            Pour l’instant, le résultat reste affiché ici : il n’est ni
            enregistré dans le dossier, ni transmis à un espace agent, et aucune
            notification FNE n’est déclenchée. Une future revue agent pourrait
            utiliser ces signaux comme aide au tri, jamais comme décision
            automatique.
          </p>
        </section>

        <div className="rounded-md border border-[#e4e6df] bg-[#f7f7f3] p-4 text-sm leading-6 text-[#4f5c53]">
          Après ton accord, la CNI est envoyée une fois à l’API SkillWokz.
          Pendant le défi, un instantané caméra est envoyé environ toutes les
          1,2 seconde pour actualiser le score. Aucun fichier ni résultat métier
          n’est enregistré; le vecteur de référence reste temporairement en
          mémoire serveur, au plus trois minutes. N’utilise que des images
          fictives ou explicitement consenties. Le défi reste expérimental et ne
          prouve pas une présence réelle.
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
                  resetCapture();
                  const selectedFile = event.currentTarget.files?.[0] ?? null;
                  setIdentityDocument(null);
                  if (identityDocumentPreviewUrl) {
                    URL.revokeObjectURL(identityDocumentPreviewUrl);
                    setIdentityDocumentPreviewUrl(null);
                  }
                  if (!selectedFile) {
                    return;
                  }
                  if (
                    !allowedIdentityDocumentTypes.has(selectedFile.type) ||
                    selectedFile.size > maxIdentityDocumentBytes
                  ) {
                    setMessage(
                      "Choisis une CNI JPG, PNG ou PDF de 8 Mo maximum.",
                    );
                    return;
                  }
                  setIdentityDocument(selectedFile);
                  setIdentityDocumentPreviewUrl(
                    URL.createObjectURL(selectedFile),
                  );
                }}
                disabled={
                  stage === "starting" ||
                  stage === "capturing" ||
                  stage === "evaluating" ||
                  isComparingPhoto
                }
                className="min-h-11 rounded-md border border-[#dce2dc] bg-white p-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-[#edfaf1] file:px-3 file:py-1.5 file:font-semibold file:text-[#087a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
              />
              <span className="font-normal text-[#657168]">
                JPG, PNG ou PDF, 8 Mo maximum. Seule la première page d’un PDF
                est analysée.
              </span>
            </label>

            {identityDocument && identityDocumentPreviewUrl ? (
              <section
                aria-label="Aperçu de la pièce d’identité"
                className="grid gap-3 rounded-md border border-[#dce2dc] bg-[#f7f7f3] p-3 sm:grid-cols-2"
              >
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[#26392d]">
                    Pièce choisie · aperçu local
                  </p>
                  {identityDocument.type === "application/pdf" ? (
                    <iframe
                      title="Aperçu du document PDF"
                      src={identityDocumentPreviewUrl}
                      className="h-64 w-full rounded-md border border-[#dce2dc] bg-white"
                    />
                  ) : (
                    <Image
                      src={identityDocumentPreviewUrl}
                      alt="Aperçu de la face avant de la pièce d’identité"
                      width={640}
                      height={480}
                      unoptimized
                      className="h-64 w-full rounded-md border border-[#dce2dc] bg-white object-contain"
                    />
                  )}
                  <p className="text-xs text-[#657168]">
                    L’aperçu reste local. Le fichier est transmis après ton
                    accord et le démarrage du défi.
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[#26392d]">
                    Portrait de référence détecté par SFace
                  </p>
                  {referenceFacePreview ? (
                    <Image
                      src={referenceFacePreview}
                      alt="Portrait détecté et aligné depuis la pièce d’identité"
                      width={640}
                      height={480}
                      unoptimized
                      className="mx-auto h-64 w-full rounded-md border border-[#dce2dc] bg-white object-contain"
                    />
                  ) : (
                    <div className="grid h-64 place-items-center rounded-md border border-dashed border-[#cbd6cc] bg-white px-5 text-center text-sm text-[#657168]">
                      Le portrait recadré apparaîtra après l’analyse de la
                      pièce.
                    </div>
                  )}
                </div>
              </section>
            ) : null}

            <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#dce2dc] p-4 text-sm leading-6 text-[#36463a]">
              <Checkbox
                checked={consent}
                onCheckedChange={(checked) => {
                  const granted = checked === true;
                  if (!granted) {
                    resetCapture();
                  }
                  setConsent(granted);
                  setConsentAt(granted ? new Date().toISOString() : null);
                }}
                disabled={
                  stage === "starting" ||
                  stage === "capturing" ||
                  stage === "evaluating" ||
                  isComparingPhoto
                }
                className="mt-1"
              />
              <span>
                J’accepte l’envoi de l’image de ma CNI puis d’images de mon
                visage capturées environ toutes les 1,2 seconde à l’API
                SkillWokz pendant ce défi, afin d’actualiser un score de
                similarité. Je comprends que les images ne sont pas enregistrées
                dans le dossier, que le vecteur de référence est gardé
                temporairement en mémoire, et que ce prototype ne garantit pas
                mon identité ni une présence réelle.
              </span>
            </label>

            {stage === "prepared" ? (
              <section
                aria-labelledby="comparison-photo-title"
                className="space-y-3 rounded-md border border-[#dce2dc] bg-[#f7f7f3] p-4"
              >
                <div>
                  <h3
                    id="comparison-photo-title"
                    className="text-sm font-semibold text-[#26392d]"
                  >
                    Test facultatif avec une autre photo
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[#657168]">
                    Cette comparaison teste uniquement la similarité statique
                    entre deux visages. Elle ne teste pas le liveness et ne
                    permet pas, à elle seule, de conclure à un faux positif.
                    Utilise une photo de test ou une photo pour laquelle tu as
                    l’autorisation.
                  </p>
                </div>
                <label className="grid gap-2 text-sm font-medium text-[#36463a]">
                  Photo à comparer avec le portrait de la CNI
                  <input
                    ref={comparisonPhotoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                    disabled={stage !== "prepared" || isComparingPhoto}
                    onChange={(event) => {
                      const selectedFile =
                        event.currentTarget.files?.[0] ?? null;
                      setPhotoConsentAt(null);
                      setPhotoComparison(null);
                      setPhotoComparisonError(null);
                      setComparisonPhoto(null);
                      setComparisonPhotoPreviewUrl(null);
                      if (!selectedFile) {
                        return;
                      }
                      if (
                        !["image/jpeg", "image/png"].includes(
                          selectedFile.type,
                        ) ||
                        selectedFile.size === 0 ||
                        selectedFile.size > maxComparisonPhotoBytes
                      ) {
                        setPhotoComparisonError(
                          "Choisis une photo JPG ou PNG de 2 Mo maximum.",
                        );
                        return;
                      }
                      setComparisonPhoto(selectedFile);
                      setComparisonPhotoPreviewUrl(
                        URL.createObjectURL(selectedFile),
                      );
                    }}
                    className="min-h-11 rounded-md border border-[#dce2dc] bg-white p-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-[#edfaf1] file:px-3 file:py-1.5 file:font-semibold file:text-[#087a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
                  />
                  <span className="font-normal text-[#657168]">
                    JPG ou PNG, 2 Mo maximum. La photo est envoyée seulement
                    après ton consentement dédié et le clic de comparaison.
                  </span>
                </label>

                {comparisonPhoto && comparisonPhotoPreviewUrl ? (
                  <Image
                    src={comparisonPhotoPreviewUrl}
                    alt="Aperçu local de la photo de comparaison"
                    width={480}
                    height={360}
                    unoptimized
                    className="h-48 w-full rounded-md border border-[#dce2dc] bg-white object-contain"
                  />
                ) : null}

                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#dce2dc] bg-white p-3 text-sm leading-5 text-[#36463a]">
                  <Checkbox
                    checked={photoConsentAt !== null}
                    onCheckedChange={(checked) => {
                      setPhotoConsentAt(
                        checked === true ? new Date().toISOString() : null,
                      );
                      setPhotoComparison(null);
                    }}
                    disabled={!comparisonPhoto || isComparingPhoto}
                    className="mt-0.5"
                  />
                  <span>
                    J’autorise l’envoi ponctuel de cette photo à l’API SkillWokz
                    pour cette comparaison, sans enregistrement dans mon
                    dossier.
                  </span>
                </label>

                <Button
                  type="button"
                  onClick={compareUploadedPhoto}
                  disabled={
                    !comparisonPhoto ||
                    !photoConsentAt ||
                    isComparingPhoto ||
                    !challenge
                  }
                  className="min-h-11 w-full rounded-md bg-[#087a49] text-white hover:bg-[#06663d] sm:w-auto"
                >
                  {isComparingPhoto ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {isComparingPhoto
                    ? "Comparaison…"
                    : "Comparer avec le portrait CNI"}
                </Button>

                {photoComparisonError ? (
                  <StatusMessage>{photoComparisonError}</StatusMessage>
                ) : null}
                {photoComparison ? (
                  <div
                    role="status"
                    className="rounded-md border border-[#dce2dc] bg-white p-3 text-sm text-[#4f5c53]"
                  >
                    {photoComparison.faceDetected &&
                    photoComparison.faceSimilarity !== null ? (
                      <>
                        <p className="font-semibold text-[#26392d]">
                          Score de similarité :{" "}
                          {photoComparison.faceSimilarity.toFixed(3)}
                        </p>
                        <p className="mt-1">
                          Seuil expérimental :{" "}
                          {photoComparison.configuredThreshold.toFixed(3)} ·{" "}
                          {photoComparison.faceMatchSignal
                            ? "au-dessus du seuil"
                            : "sous le seuil"}
                        </p>
                      </>
                    ) : (
                      <p>
                        Aucun visage unique n’a été détecté dans cette photo;
                        aucun score n’est disponible.
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-5 text-[#657168]">
                      Un score au-dessus du seuil n’est pas une preuve
                      d’identité ni une décision de faux positif. Le résultat
                      doit être interprété comme un signal expérimental.
                    </p>
                  </div>
                ) : null}
              </section>
            ) : null}

            {stage === "capturing" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-md border border-[#dce2dc] bg-[#f7f7f3] p-3">
                  <p className="text-sm font-semibold text-[#26392d]">
                    Capture caméra en direct
                  </p>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    aria-label="Aperçu en direct de la caméra"
                    className="h-64 w-full rounded-md bg-black object-contain"
                  />
                  <p className="text-sm text-[#4f5c53]">{instruction}</p>
                  <p aria-live="polite" className="text-xs text-[#657168]">
                    Capture automatique dans {captureCountdown}…
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Progression avant capture automatique"
                    aria-valuemin={0}
                    aria-valuemax={3}
                    aria-valuenow={3 - captureCountdown}
                    className="h-1.5 overflow-hidden rounded-full bg-[#dfe8e0]"
                  >
                    <div
                      className="h-full rounded-full bg-[#087a49] transition-[width] duration-1000"
                      style={{
                        width: `${((3 - captureCountdown) / 3) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <div
                  aria-live="polite"
                  className="space-y-3 rounded-md border border-[#dce2dc] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#26392d]">
                      Comparaison actualisée par l’API
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#657168]">
                      Le score compare un instantané webcam au portrait de
                      référence. Il ne prouve pas une présence réelle.
                    </p>
                  </div>
                  {livePreview?.faceDetected &&
                  livePreview.faceSimilarity !== null ? (
                    <>
                      <p className="text-2xl font-semibold tabular-nums text-[#087a49]">
                        {livePreview.faceSimilarity.toFixed(3)}
                      </p>
                      <p className="text-sm text-[#4f5c53]">
                        {livePreview.faceMatchSignal
                          ? "Similarité au-dessus du seuil expérimental"
                          : "Similarité sous le seuil expérimental"}
                      </p>
                      <div
                        role="progressbar"
                        aria-label="Score de similarité faciale instantané, non décisionnel"
                        aria-valuemin={0}
                        aria-valuemax={1}
                        aria-valuenow={Math.max(
                          0,
                          Math.min(1, livePreview.faceSimilarity),
                        )}
                        className="h-2 overflow-hidden rounded-full bg-[#e6ebe7]"
                      >
                        <div
                          className="h-full rounded-full bg-[#20bb61] transition-[width]"
                          style={{
                            width: `${Math.max(0, Math.min(1, livePreview.faceSimilarity)) * 100}%`,
                          }}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-[#657168]">
                      {livePreview
                        ? "Aucun visage unique détecté sur le dernier instantané."
                        : "En attente de la première analyse caméra…"}
                    </p>
                  )}
                  <p className="text-xs text-[#657168]">
                    Étape {captureSteps.indexOf(step ?? "center") + 1} sur 3 ·
                    mise à jour toutes les 1,2 seconde environ
                  </p>
                </div>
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
                tone={
                  stage === "completed" || stage === "prepared"
                    ? "success"
                    : "neutral"
                }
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

            {stage === "prepared" ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  disabled={!enabled}
                  onClick={beginCapture}
                  className="min-h-11 w-full rounded-md bg-[#087a49] text-white hover:bg-[#06663d] sm:w-auto"
                >
                  <VideoOff aria-hidden="true" />
                  Démarrer le défi de mouvements
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isComparingPhoto}
                  onClick={prepareReference}
                  className="min-h-11 w-full sm:w-auto"
                >
                  Réextraire le portrait
                </Button>
              </div>
            ) : stage !== "capturing" &&
              stage !== "evaluating" &&
              stage !== "completed" ? (
              <Button
                type="button"
                disabled={
                  !identityDocument ||
                  !consent ||
                  !enabled ||
                  stage === "starting"
                }
                onClick={prepareReference}
                className="min-h-11 w-full rounded-md bg-[#087a49] text-white hover:bg-[#06663d] sm:w-auto"
              >
                {stage === "starting" ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <VideoOff aria-hidden="true" />
                )}
                {stage === "starting"
                  ? referenceFacePreview
                    ? "Ouverture de la caméra…"
                    : "Extraction du portrait…"
                  : "Extraire le portrait de la CNI"}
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
