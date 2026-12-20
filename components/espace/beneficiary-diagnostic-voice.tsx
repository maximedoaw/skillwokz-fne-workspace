"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  Expand,
  LoaderCircle,
  Mic,
  MicOff,
  PhoneOff,
  Shrink,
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

import type { DiagnosticMessage } from "@/components/espace/beneficiary-diagnostic-types";

type CallPhase = "idle" | "connecting" | "live" | "ended" | "error";
type VoiceContextMessage = Pick<DiagnosticMessage, "role" | "content">;

export function BeneficiaryDiagnosticVoice({
  includeCvContext,
  contextMessages,
  onTranscript,
  onActiveChange,
}: {
  includeCvContext: boolean;
  contextMessages: VoiceContextMessage[];
  onTranscript: (messages: DiagnosticMessage[]) => void;
  onActiveChange: (isActive: boolean) => void;
}) {
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [lines, setLines] = useState<DiagnosticMessage[]>([]);
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioConsentGranted, setAudioConsentGranted] = useState(false);
  const [activeBotText, setActiveBotText] = useState("");
  const [activeUserText, setActiveUserText] = useState("");
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const clientRef = useRef<PipecatClient | null>(null);
  const cameraRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const callRoomRef = useRef<HTMLElement | null>(null);
  const linesRef = useRef<DiagnosticMessage[]>([]);
  const botTextBufferRef = useRef("");
  const endingRef = useRef(false);
  const nativeFullscreenRef = useRef(false);
  const callStartedAtRef = useRef<number | null>(null);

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
  }, [hasCameraStream, phase]);

  useEffect(() => {
    const syncFullscreenState = () => {
      if (document.fullscreenElement === callRoomRef.current) {
        nativeFullscreenRef.current = true;
        setIsFullscreen(true);
      } else if (nativeFullscreenRef.current) {
        nativeFullscreenRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () => document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        document.fullscreenElement !== callRoomRef.current
      ) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (phase !== "live") {
      return;
    }

    callStartedAtRef.current ??= Date.now();
    const updateDuration = () => {
      if (callStartedAtRef.current !== null) {
        setCallSeconds(
          Math.floor((Date.now() - callStartedAtRef.current) / 1000),
        );
      }
    };
    updateDuration();
    const intervalId = window.setInterval(updateDuration, 1000);
    return () => window.clearInterval(intervalId);
  }, [phase]);

  useEffect(
    () => () => {
      endingRef.current = true;
      void clientRef.current?.disconnect().catch(() => undefined);
      stopCamera();
      if (document.fullscreenElement === callRoomRef.current) {
        void document.exitFullscreen().catch(() => undefined);
      }
    },
    [stopCamera],
  );

  const startCall = async () => {
    if (
      phase === "connecting" ||
      phase === "live" ||
      !audioConsentGranted
    ) {
      return;
    }

    endingRef.current = false;
    setLines([]);
    linesRef.current = [];
    botTextBufferRef.current = "";
    setError("");
    setWarning("");
    setActiveBotText("");
    setActiveUserText("");
    setIsTranscriptOpen(false);
    setIsAgentSpeaking(false);
    setIsUserSpeaking(false);
    callStartedAtRef.current = null;
    setCallSeconds(0);
    setIsMicEnabled(true);
    setIsCameraEnabled(true);
    setPhase("connecting");
    onActiveChange(true);

    try {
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

      const response = await fetch("/api/diagnostic/voice-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contextMessages: contextMessages.map(({ role, content }) => ({
            role,
            content,
          })),
          includeCv: includeCvContext,
        }),
        cache: "no-store",
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readError(payload, "Impossible de démarrer la visio."));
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
            flushAssistantText();
            onTranscript(linesRef.current);
            stopCamera();
            setIsAgentSpeaking(false);
            setIsUserSpeaking(false);
            setActiveBotText("");
            setActiveUserText("");
            onActiveChange(false);
            setPhase("error");
            setError(
              "La connexion à la visio a été interrompue. Vérifie ton réseau puis réessaie.",
            );
          },
          onBotStartedSpeaking: () => {
            setIsAgentSpeaking(true);
            setIsUserSpeaking(false);
            setActiveUserText("");
          },
          onBotStoppedSpeaking: () => setIsAgentSpeaking(false),
          onUserStartedSpeaking: () => {
            setIsUserSpeaking(true);
            setIsAgentSpeaking(false);
            setActiveBotText("");
          },
          onUserStoppedSpeaking: () => setIsUserSpeaking(false),
          onBotLlmText: (data: BotLLMTextData) => {
            botTextBufferRef.current += data.text;
            setActiveBotText(botTextBufferRef.current);
          },
          onBotLlmStopped: flushAssistantText,
          onUserTranscript: (data: TranscriptData) => {
            if (data.final) {
              appendLine("user", data.text);
              setActiveUserText("");
            } else {
              setActiveUserText(data.text);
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
              flushAssistantText();
              onTranscript(linesRef.current);
              void clientRef.current?.disconnect().catch(() => undefined);
              stopCamera();
              setIsAgentSpeaking(false);
              setIsUserSpeaking(false);
              setActiveBotText("");
              setActiveUserText("");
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
          : "Impossible de démarrer la visioconférence.",
      );
      setPhase("error");
      setActiveBotText("");
      setActiveUserText("");
      onActiveChange(false);
      await clientRef.current?.disconnect().catch(() => undefined);
      clientRef.current = null;
      stopCamera();
    }
  };

  function flushAssistantText() {
    appendLine("assistant", botTextBufferRef.current);
    botTextBufferRef.current = "";
    setActiveBotText("");
  }

  const endCall = async () => {
    endingRef.current = true;
    flushAssistantText();
    await clientRef.current?.disconnect().catch(() => undefined);
    clientRef.current = null;
    stopCamera();
    setIsAgentSpeaking(false);
    setIsUserSpeaking(false);
    setActiveBotText("");
    setActiveUserText("");
    onActiveChange(false);
    setPhase("ended");
    onTranscript(linesRef.current);
    if (document.fullscreenElement === callRoomRef.current) {
      await document.exitFullscreen().catch(() => undefined);
    }
    nativeFullscreenRef.current = false;
    setIsFullscreen(false);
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

  const toggleFullscreen = async () => {
    const callRoom = callRoomRef.current;
    if (!callRoom) {
      return;
    }

    setError("");
    if (isFullscreen) {
      if (document.fullscreenElement === callRoom) {
        try {
          await document.exitFullscreen();
        } catch {
          setError("Impossible de quitter le plein écran. Utilise Échap pour revenir.");
          return;
        }
      }
      nativeFullscreenRef.current = false;
      setIsFullscreen(false);
      return;
    }

    if (typeof callRoom.requestFullscreen === "function") {
      try {
        await callRoom.requestFullscreen();
        nativeFullscreenRef.current = true;
      } catch {
        nativeFullscreenRef.current = false;
      }
    }
    setIsFullscreen(true);
  };

  const activePhrase = isAgentSpeaking
    ? getCurrentPhrase(activeBotText) || "suzanne parle…"
    : isUserSpeaking
      ? getCurrentPhrase(activeUserText) || "À toi…"
      : getCurrentPhrase(activeBotText || activeUserText);
  const canStartCall = audioConsentGranted;

  return (
    <section
      ref={callRoomRef}
      aria-label="Visioconférence avec suzanne"
      style={
        isFullscreen
          ? {
              paddingTop: "max(12px, env(safe-area-inset-top))",
              paddingRight: "max(12px, env(safe-area-inset-right))",
              paddingBottom: "max(12px, env(safe-area-inset-bottom))",
              paddingLeft: "max(12px, env(safe-area-inset-left))",
            }
          : undefined
      }
      className={
        isFullscreen
          ? "fixed inset-0 z-[120] flex h-[100dvh] w-full min-h-0 flex-col gap-3 overflow-hidden rounded-none bg-[#06170f] p-3 text-white sm:gap-4 sm:p-5"
          : phase === "live" || phase === "connecting"
            ? "space-y-4 rounded-xl bg-[#06170f] p-3 text-white sm:p-5"
            : "space-y-4"
      }
    >
      {phase !== "live" && phase !== "connecting" ? (
        <>
          <div className="space-y-3 rounded-lg border border-[#dce2dc] bg-white p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-[#36443b]">
              <input
                type="checkbox"
                checked={audioConsentGranted}
                onChange={(event) =>
                  setAudioConsentGranted(event.target.checked)
                }
                className="mt-0.5 size-5 shrink-0 accent-[#087a49]"
              />
              <span>
                J’accepte de transmettre le son de mon microphone au service
                SkillWokz. En mode Visio, l’image reste un aperçu local et
                n’est pas envoyée à l’agent.
              </span>
            </label>
            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                {error}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => void startCall()}
              disabled={!canStartCall}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#087a49] px-4 text-sm font-semibold text-white hover:bg-[#06663d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Video size={17} aria-hidden="true" />
              {phase === "error" ? "Réessayer la visio" : "Démarrer la visio"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div
            className={`grid shrink-0 items-center gap-2 ${
              isFullscreen ? "grid-cols-[3rem_minmax(0,1fr)_3rem]" : "grid-cols-[minmax(0,1fr)_auto]"
            }`}
          >
            {isFullscreen ? (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Quitter le plein écran"
                className="grid size-11 place-items-center rounded-full bg-[#153a26] text-white hover:bg-[#204d34]"
              >
                <Shrink size={20} aria-hidden="true" />
              </button>
            ) : null}
            <div className={isFullscreen ? "text-center" : ""}>
              <p className="text-sm font-semibold">Diagnostic FNE en visio</p>
              <p className="text-xs text-[#c5d2c9]">
                {isFullscreen ? "Étape 2 sur 5 · " : ""}
                {phase === "live" ? "En direct avec suzanne" : "Connexion à suzanne…"}
              </p>
            </div>
            {isFullscreen ? (
              <span
                aria-label={`Durée de l’appel : ${formatDuration(callSeconds)}`}
                className="text-right text-sm tabular-nums text-[#c5d2c9]"
              >
                {formatDuration(callSeconds)}
              </span>
            ) : phase === "live" ? (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={
                  isFullscreen ? "Quitter le plein écran" : "Passer en plein écran"
                }
                title={
                  isFullscreen ? "Quitter le plein écran" : "Plein écran"
                }
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-medium text-white hover:bg-white/20"
              >
                {isFullscreen ? (
                  <Shrink size={17} aria-hidden="true" />
                ) : (
                  <Expand size={17} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? "Quitter le plein écran" : "Plein écran"}
                </span>
              </button>
            ) : null}
          </div>

          <div
            className={`relative mx-auto flex w-full flex-1 items-center justify-center overflow-hidden rounded-xl bg-[#0c2b1a] ${
              isFullscreen
                ? "min-h-0 max-w-[96rem]"
                : "min-h-72 sm:min-h-[min(65vh,44rem)]"
            }`}
          >
            <div className="flex flex-col items-center gap-2 sm:gap-3">
              <span
                className={`grid size-32 place-items-center rounded-full border-[10px] border-[#15384b] bg-[#42dc82] text-6xl font-semibold text-[#082c19] transition-shadow ${
                  isAgentSpeaking
                    ? "animate-pulse shadow-[0_0_0_12px_rgba(66,220,130,0.2)]"
                    : ""
                } ${isFullscreen ? "size-28 text-5xl sm:size-40 sm:text-7xl lg:size-48" : ""}`}
              >
                S
              </span>
              <span className="text-lg font-semibold">suzanne</span>
              <span className="text-sm text-[#c5d2c9]">
                {isAgentSpeaking
                  ? "suzanne parle…"
                  : isUserSpeaking
                    ? "À toi…"
                    : "À l’écoute"}
              </span>
            </div>
            {hasCameraStream ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                aria-label="Aperçu local de ta caméra"
                className={`absolute bottom-3 right-3 h-32 w-24 rounded-lg border-2 bg-black object-cover shadow-lg sm:bottom-6 sm:right-6 sm:h-48 sm:w-36 ${
                  isUserSpeaking
                    ? "animate-pulse border-[#42dc82] ring-4 ring-[#42dc82]/40"
                    : "border-white/50"
                }`}
              />
            ) : null}
            <span className="absolute bottom-3 left-3 rounded bg-black/50 px-2 py-1 text-xs text-white">
              Ta caméra reste locale
            </span>
          </div>

          <div
            aria-live="polite"
            aria-label="Phrase en cours"
            className={`shrink-0 space-y-1 rounded-xl bg-white px-4 py-3 text-[#17231b] ${
              isFullscreen ? "mx-auto w-full max-w-[96rem]" : ""
            }`}
          >
            <p className="text-xs font-medium uppercase tracking-wide text-[#68736b]">
              {isAgentSpeaking ? "suzanne" : isUserSpeaking ? "Vous" : "Échange"}
            </p>
            <p className="line-clamp-2 text-base leading-6 sm:line-clamp-3">
              {activePhrase ||
                (phase === "live"
                  ? "À l’écoute de votre réponse…"
                  : "Connexion à suzanne…")}
            </p>
          </div>

          {warning ? (
            <p role="status" className="max-h-14 shrink-0 overflow-y-auto text-sm text-amber-200">
              {warning}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="max-h-14 shrink-0 overflow-y-auto text-sm text-red-200">
              {error}
            </p>
          ) : null}

          {phase === "live" ? (
            <div className="flex shrink-0 items-center justify-center gap-3">
              <button
                type="button"
                onClick={toggleMicrophone}
                aria-label={
                  isMicEnabled ? "Couper le microphone" : "Activer le microphone"
                }
                className="inline-flex size-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:size-14"
              >
                {isMicEnabled ? (
                  <Mic size={18} aria-hidden="true" />
                ) : (
                  <MicOff size={18} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleCamera}
                aria-label={
                  isCameraEnabled
                    ? "Masquer l’aperçu caméra"
                    : "Afficher l’aperçu caméra"
                }
                className="inline-flex size-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:size-14"
              >
                {isCameraEnabled ? (
                  <Video size={18} aria-hidden="true" />
                ) : (
                  <VideoOff size={18} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void endCall()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#b42318] px-5 text-sm font-semibold text-white hover:bg-[#922018] sm:min-h-14"
              >
                <PhoneOff size={16} aria-hidden="true" />
                Terminer
              </button>
            </div>
          ) : (
            <div
              role="status"
              className="flex min-h-11 shrink-0 items-center justify-center gap-2 text-sm text-[#c5d2c9]"
            >
              <LoaderCircle
                size={18}
                className="animate-spin"
                aria-hidden="true"
              />
              Connexion à suzanne…
            </div>
          )}
        </>
      )}
      {lines.length > 0 ? (
        <div
          className={`shrink-0 rounded-xl border border-[#dce2dc] bg-white p-3 text-[#17231b] ${
            isFullscreen ? "max-h-[22dvh] overflow-y-auto" : ""
          }`}
        >
          <button
            type="button"
            aria-expanded={isTranscriptOpen}
            aria-controls="beneficiary-voice-transcript"
            onClick={() => setIsTranscriptOpen((open) => !open)}
            className="flex min-h-10 w-full items-center justify-between gap-3 rounded-md px-2 text-left text-sm font-semibold text-[#17643a] hover:bg-[#f1f8f3]"
          >
            <span>
              {isTranscriptOpen
                ? "Masquer la transcription"
                : `Voir toute la transcription (${lines.length})`}
            </span>
            <ChevronDown
              size={18}
              aria-hidden="true"
              className={`shrink-0 transition-transform ${
                isTranscriptOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {isTranscriptOpen ? (
            <div
              id="beneficiary-voice-transcript"
              aria-label="Transcription complète de l’échange"
              className={`mt-2 max-h-56 space-y-2 overflow-y-auto border-t border-[#e2e8e3] pt-3 ${
                isFullscreen ? "max-h-[15dvh]" : "sm:max-h-[35vh]"
              }`}
            >
              {lines.map((line) => (
                <p
                  key={line.id}
                  className={`text-sm leading-5 ${
                    line.role === "assistant" ? "text-[#31513d]" : "text-right"
                  }`}
                >
                  <span className="font-semibold">
                    {line.role === "assistant" ? "suzanne" : "Vous"} :
                  </span>{" "}
                  {line.content}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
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

function getCurrentPhrase(text: string): string {
  const phrases = text.match(/[^.!?]+(?:[.!?]+|$)/g);
  return phrases?.[phrases.length - 1]?.trim() ?? text.trim();
}
