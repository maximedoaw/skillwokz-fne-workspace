"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  LoaderCircle,
  Mic,
  MicOff,
  PhoneOff,
  Video,
  VideoOff,
} from "lucide-react";
import {
  PipecatClient,
  type BotLLMTextData,
  type RTVIMessage,
  type TranscriptData,
} from "@pipecat-ai/client-js";
import { WebSocketTransport } from "@pipecat-ai/websocket-transport";

import type {
  DiagnosticMessage,
  DiagnosticMode,
} from "@/components/espace/beneficiary-diagnostic-types";

type VoicePhase = "idle" | "connecting" | "live" | "ended" | "error";
type VoiceContextMessage = Pick<DiagnosticMessage, "role" | "content">;

export function BeneficiaryDiagnosticVoice({
  mode,
  contextMessages,
  onTranscript,
  onActiveChange,
}: {
  mode: Exclude<DiagnosticMode, "text">;
  contextMessages: VoiceContextMessage[];
  onTranscript: (messages: DiagnosticMessage[]) => void;
  onActiveChange: (isActive: boolean) => void;
}) {
  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [lines, setLines] = useState<DiagnosticMessage[]>([]);
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const clientRef = useRef<PipecatClient | null>(null);
  const cameraRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const linesRef = useRef<DiagnosticMessage[]>([]);
  const botTextBufferRef = useRef("");
  const endingRef = useRef(false);

  const appendLine = useCallback(
    (role: DiagnosticMessage["role"], content: string) => {
      const text = content.trim();
      if (!text) {
        return;
      }
      const message: DiagnosticMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        role,
        content: text,
        createdAt: new Date().toISOString(),
        source: "voice",
      };
      linesRef.current = [...linesRef.current, message];
      setLines(linesRef.current);
    },
    [],
  );

  const stopCamera = useCallback(() => {
    cameraRef.current?.getTracks().forEach((track) => track.stop());
    cameraRef.current = null;
    setHasCameraStream(false);
  }, []);

  useEffect(() => {
    if (videoRef.current && cameraRef.current) {
      videoRef.current.srcObject = cameraRef.current;
    }
  }, [phase]);

  useEffect(
    () => () => {
      endingRef.current = true;
      void clientRef.current?.disconnect().catch(() => undefined);
      stopCamera();
    },
    [stopCamera],
  );

  const startCall = async () => {
    if (phase === "connecting" || phase === "live") {
      return;
    }
    endingRef.current = false;
    setLines([]);
    linesRef.current = [];
    botTextBufferRef.current = "";
    setError("");
    setWarning("");
    setPhase("connecting");
    onActiveChange(true);

    try {
      if (mode === "video") {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Ce navigateur ne permet pas l’accès à la caméra.");
        }
        cameraRef.current = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
        });
        setHasCameraStream(true);
      }

      const response = await fetch("/api/diagnostic/voice-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contextMessages: contextMessages.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
        cache: "no-store",
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readError(payload, "Impossible de démarrer la voix."));
      }
      const session = parseVoiceSession(payload);

      const client = new PipecatClient({
        transport: new WebSocketTransport(),
        enableMic: true,
        enableCam: false,
        callbacks: {
          onConnected: () => {
            if (!endingRef.current) {
              setError("");
              setPhase("live");
            }
          },
          onDisconnected: () => {
            if (endingRef.current) {
              return;
            }
            endingRef.current = true;
            if (botTextBufferRef.current.trim()) {
              appendLine("assistant", botTextBufferRef.current);
              botTextBufferRef.current = "";
            }
            onTranscript(linesRef.current);
            stopCamera();
            onActiveChange(false);
            setPhase("error");
            setError(
              "La connexion vocale a été interrompue. Vérifie ton réseau puis réessaie.",
            );
          },
          onBotLlmText: (data: BotLLMTextData) => {
            botTextBufferRef.current += data.text;
          },
          onBotLlmStopped: () => {
            appendLine("assistant", botTextBufferRef.current);
            botTextBufferRef.current = "";
          },
          onUserTranscript: (data: TranscriptData) => {
            if (data.final) {
              appendLine("user", data.text);
            }
          },
          onError: (message: RTVIMessage) => {
            const details =
              typeof message.data === "object" && message.data !== null
                ? (message.data as Record<string, unknown>)
                : {};
            if (details.fatal === true) {
              const description =
                (typeof details.message === "string" && details.message) ||
                (typeof details.error === "string" && details.error) ||
                "Le service vocal a interrompu l’échange.";
              endingRef.current = true;
              if (botTextBufferRef.current.trim()) {
                appendLine("assistant", botTextBufferRef.current);
                botTextBufferRef.current = "";
              }
              onTranscript(linesRef.current);
              void clientRef.current?.disconnect().catch(() => undefined);
              stopCamera();
              setError(description);
              setPhase("error");
              onActiveChange(false);
            } else if (typeof details.message === "string") {
              setWarning(details.message);
            }
          },
        },
      });
      clientRef.current = client;
      await client.connect({ wsUrl: session.wsUrl });
      if (!endingRef.current) {
        setPhase("live");
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Impossible de démarrer l’échange vocal.",
      );
      setPhase("error");
      onActiveChange(false);
      await clientRef.current?.disconnect().catch(() => undefined);
      clientRef.current = null;
      stopCamera();
    }
  };

  const endCall = async () => {
    endingRef.current = true;
    if (botTextBufferRef.current.trim()) {
      appendLine("assistant", botTextBufferRef.current);
      botTextBufferRef.current = "";
    }
    await clientRef.current?.disconnect().catch(() => undefined);
    clientRef.current = null;
    stopCamera();
    onActiveChange(false);
    setPhase("ended");
    onTranscript(linesRef.current);
  };

  const toggleMicrophone = () => {
    const nextEnabled = !isMicEnabled;
    clientRef.current?.enableMic(nextEnabled);
    setIsMicEnabled(nextEnabled);
  };

  const toggleCamera = () => {
    const nextEnabled = !isCameraEnabled;
    cameraRef.current
      ?.getVideoTracks()
      .forEach((track) => (track.enabled = nextEnabled));
    setIsCameraEnabled(nextEnabled);
  };

  const lastTranscriptLine = lines[lines.length - 1];

  return (
    <div className="space-y-4">
      {mode === "video" ? (
        <div className="relative mx-auto flex aspect-[0.72/1] max-h-[34rem] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-[#06170f] text-white">
          <div className="absolute inset-3 rounded-xl bg-[#0c2b1a]" />
          <div className="relative z-10 flex flex-col items-center gap-2">
            <span className="grid size-32 place-items-center rounded-full border-[10px] border-[#15384b] bg-[#42dc82] text-6xl font-semibold text-[#082c19] shadow-[0_0_0_8px_rgba(66,220,130,0.12)]">
              S
            </span>
            <span className="text-lg font-semibold">Sybil</span>
          </div>
          {phase === "live" && hasCameraStream ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label="Aperçu local de ta caméra"
              className="absolute bottom-6 right-6 z-20 h-40 w-28 rounded-lg border-2 border-white/50 bg-black object-cover shadow-lg"
            />
          ) : null}
          <span className="absolute left-6 top-6 z-10 text-sm text-[#c5d2c9]">
            {phase === "live" ? "Diagnostic FNE en visio" : "Diagnostic FNE"}
          </span>
          {phase === "live" ? (
            <span className="absolute bottom-3 left-6 z-10 rounded bg-black/50 px-2 py-1 text-xs text-white">
              Ta caméra reste locale
            </span>
          ) : null}
        </div>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl bg-[#f0f7f2]">
          <span className="grid size-16 place-items-center rounded-full bg-[#087a49] text-2xl font-semibold text-white">
            S
          </span>
          <span className="text-sm font-medium text-[#31513d]">
            Sybil · Diagnostic FNE
          </span>
        </div>
      )}

      <p className="rounded-md border border-[#dce8df] bg-[#f8fbf8] px-3 py-2 text-xs leading-5 text-[#526258]">
        {mode === "video"
          ? "Le microphone est transmis à SkillWokz. La caméra reste un aperçu local : aucune vidéo n’est envoyée à l’agent."
          : "Ton microphone est transmis au service vocal SkillWokz pour cet échange."}
      </p>

      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
      {warning ? (
        <p role="status" className="text-sm text-amber-800">
          {warning}
        </p>
      ) : null}

      {mode === "video" ? (
        <div className="space-y-1 rounded-xl bg-white px-4 py-3">
          <p className="text-xs font-medium text-[#68736b]">Sous-titres</p>
          <p className="text-base leading-6 text-[#17231b]">
            {lastTranscriptLine?.content ||
              (phase === "live"
                ? "Je t’écoute. Réponds naturellement."
                : "Le texte de l’échange apparaîtra ici.")}
          </p>
        </div>
      ) : null}

      {lines.length > 0 ? (
        <div
          aria-live="polite"
          aria-label="Transcription de l’échange vocal"
          className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-[#e2e8e3] bg-white p-3"
        >
          {lines.map((line) => (
            <p
              key={line.id}
              className={`text-sm leading-5 ${
                line.role === "assistant"
                  ? "text-[#31513d]"
                  : "text-right text-[#17231b]"
              }`}
            >
              <span className="font-semibold">
                {line.role === "assistant" ? "Sybil" : "Toi"} :
              </span>{" "}
              {line.content}
            </p>
          ))}
        </div>
      ) : null}

      {phase === "live" ? (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleMicrophone}
            aria-label={isMicEnabled ? "Couper le microphone" : "Activer le microphone"}
            className="inline-flex size-11 items-center justify-center rounded-full border border-[#cbd8ce] bg-white text-[#31513d] hover:bg-[#f0f7f2]"
          >
            {isMicEnabled ? (
              <Mic size={18} aria-hidden="true" />
            ) : (
              <MicOff size={18} aria-hidden="true" />
            )}
          </button>
          {mode === "video" ? (
            <button
              type="button"
              onClick={toggleCamera}
              aria-label={isCameraEnabled ? "Masquer l’aperçu caméra" : "Afficher l’aperçu caméra"}
              className="inline-flex size-11 items-center justify-center rounded-full border border-[#cbd8ce] bg-white text-[#31513d] hover:bg-[#f0f7f2]"
            >
              {isCameraEnabled ? (
                <Video size={18} aria-hidden="true" />
              ) : (
                <VideoOff size={18} aria-hidden="true" />
              )}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void endCall()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
          >
            <PhoneOff size={16} aria-hidden="true" />
            Terminer
          </button>
        </div>
      ) : phase === "connecting" ? (
        <div className="flex min-h-11 items-center justify-center gap-2 text-sm text-[#526258]">
          <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          Connexion à Sybil…
        </div>
      ) : phase === "ended" ? (
        <p role="status" className="text-center text-sm text-[#526258]">
          Échange terminé. Sa transcription a été ajoutée au diagnostic.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => void startCall()}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#087a49] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#06663d] disabled:opacity-60"
        >
          {mode === "video" ? (
            <Video size={17} aria-hidden="true" />
          ) : (
            <Mic size={17} aria-hidden="true" />
          )}
          {phase === "error" ? "Réessayer" : "Démarrer l’échange"}
        </button>
      )}
      {mode === "video" ? (
        <p className="text-center text-xs leading-5 text-[#68736b]">
          Connexion faible ? Termine l’échange, puis passe en audio : la
          transcription restera dans le diagnostic.
        </p>
      ) : null}
    </div>
  );
}

function readError(payload: unknown, fallback: string): string {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

function parseVoiceSession(
  payload: unknown,
): { sessionId: string; wsUrl: string } {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("sessionId" in payload) ||
    typeof payload.sessionId !== "string" ||
    !("wsUrl" in payload) ||
    typeof payload.wsUrl !== "string"
  ) {
    throw new Error("Le service vocal a retourné une session invalide.");
  }
  return {
    sessionId: payload.sessionId,
    wsUrl: payload.wsUrl,
  };
}
