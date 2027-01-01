"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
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
  type BotOutputData,
  type BotLLMTextData,
  type RTVIMessage,
  type TranscriptData,
} from "@pipecat-ai/client-js";
import { WebSocketTransport } from "@pipecat-ai/websocket-transport";

import type { DiagnosticMessage } from "@/components/espace/beneficiary-diagnostic-types";

type CallPhase = "idle" | "connecting" | "live" | "ended" | "error";
type SubtitleSpeaker = "Suzanne" | "Vous" | null;
type VoiceContextMessage = Pick<DiagnosticMessage, "role" | "content">;

export function BeneficiaryDiagnosticVoice({
  opportunityId,
  includeCvContext,
  contextMessages,
  onTranscript,
  onTranscriptUpdate,
  onActiveChange,
}: {
  opportunityId?: string;
  includeCvContext: boolean;
  contextMessages: VoiceContextMessage[];
  onTranscript: (messages: DiagnosticMessage[], conversationId: string) => void;
  onTranscriptUpdate: (
    messages: DiagnosticMessage[],
    conversationId: string,
  ) => void;
  onActiveChange: (isActive: boolean) => void;
}) {
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioConsentGranted, setAudioConsentGranted] = useState(false);
  const [activeBotText, setActiveBotText] = useState("");
  const [activeBotSpokenText, setActiveBotSpokenText] = useState("");
  const [activeUserText, setActiveUserText] = useState("");
  const [subtitleSpeaker, setSubtitleSpeaker] =
    useState<SubtitleSpeaker>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const clientRef = useRef<PipecatClient | null>(null);
  const callSoundRef = useRef<HTMLAudioElement | null>(null);
  const cameraRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const callRoomRef = useRef<HTMLElement | null>(null);
  const linesRef = useRef<DiagnosticMessage[]>([]);
  const botTextBufferRef = useRef("");
  const botFullTextRef = useRef("");
  const botSpokenWordsRef = useRef("");
  const botSpeechSegmentOffsetsRef = useRef(new Map<number, number>());
  const botOutputSearchOffsetRef = useRef(0);
  const endingRef = useRef(false);
  const nativeFullscreenRef = useRef(false);
  const callStartedAtRef = useRef<number | null>(null);
  const conversationIdRef = useRef<string | null>(null);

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
      if (conversationIdRef.current) {
        onTranscriptUpdate(linesRef.current, conversationIdRef.current);
      }
    },
    [onTranscriptUpdate],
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
      callSoundRef.current?.pause();
      if (document.fullscreenElement === callRoomRef.current) {
        void document.exitFullscreen().catch(() => undefined);
      }
    },
    [stopCamera],
  );

  const playCallSound = async () => {
    const audio = callSoundRef.current;
    if (!audio) {
      return;
    }

    audio.pause();
    audio.currentTime = 0;
    let resolvePlayback = () => {};
    let playbackFailed = false;
    let playbackTimedOut = false;
    const playbackEnded = new Promise<void>((resolve) => {
      resolvePlayback = resolve;
    });
    const finishPlayback = () => {
      window.clearTimeout(timeoutId);
      audio.removeEventListener("ended", finishPlayback);
      audio.removeEventListener("error", failPlayback);
      audio.removeEventListener("pause", finishPlayback);
      resolvePlayback();
    };
    const failPlayback = () => {
      playbackFailed = true;
      finishPlayback();
    };

    const timeoutId = window.setTimeout(() => {
      playbackTimedOut = true;
      audio.pause();
      finishPlayback();
    }, 15_000);
    audio.addEventListener("ended", finishPlayback);
    audio.addEventListener("error", failPlayback);
    audio.addEventListener("pause", finishPlayback);

    try {
      await audio.play();
      await playbackEnded;
    } catch {
      failPlayback();
    }

    if (playbackFailed || playbackTimedOut) {
      setWarning("Le son d’introduction n’a pas pu être lu correctement.");
    }
  };

  const startCall = async () => {
    if (
      phase === "connecting" ||
      phase === "live" ||
      !audioConsentGranted
    ) {
      return;
    }

    endingRef.current = false;
    conversationIdRef.current = null;
    linesRef.current = [];
    botTextBufferRef.current = "";
    botFullTextRef.current = "";
    botSpokenWordsRef.current = "";
    botSpeechSegmentOffsetsRef.current.clear();
    botOutputSearchOffsetRef.current = 0;
    setError("");
    setWarning("");
    setActiveBotText("");
    setActiveBotSpokenText("");
    setActiveUserText("");
    setSubtitleSpeaker(null);
    setIsAgentSpeaking(false);
    setIsUserSpeaking(false);
    callStartedAtRef.current = null;
    setCallSeconds(0);
    setIsMicEnabled(true);
    setIsCameraEnabled(true);
    setPhase("connecting");
    onActiveChange(true);

    try {
      const callSoundPromise = playCallSound();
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

      const response = await fetch(opportunityId
        ? `/api/opportunities/${encodeURIComponent(opportunityId)}/interview`
        : "/api/diagnostic/voice-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opportunityId ? { action: "voice-start" } : {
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
      const session = opportunityId && payload && typeof payload === "object" &&
        "sessionId" in payload && typeof payload.sessionId === "string" &&
        "wsUrl" in payload && typeof payload.wsUrl === "string" &&
        "attemptId" in payload && typeof payload.attemptId === "string"
        ? { sessionId: payload.sessionId, wsUrl: payload.wsUrl, conversationId: payload.attemptId }
        : parseVoiceSession(payload);
      conversationIdRef.current = session.conversationId;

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
            if (conversationIdRef.current && linesRef.current.length > 0) {
              onTranscript(linesRef.current, conversationIdRef.current);
            }
            stopCamera();
            setIsAgentSpeaking(false);
            setIsUserSpeaking(false);
            setActiveBotText("");
            setActiveBotSpokenText("");
            setActiveUserText("");
            setSubtitleSpeaker(null);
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
            setSubtitleSpeaker("Suzanne");
          },
          onBotStoppedSpeaking: () => setIsAgentSpeaking(false),
          onUserStartedSpeaking: () => {
            setIsUserSpeaking(true);
            setIsAgentSpeaking(false);
            setActiveBotText("");
            setActiveBotSpokenText("");
            setActiveUserText("");
            setSubtitleSpeaker("Vous");
          },
          onUserStoppedSpeaking: () => setIsUserSpeaking(false),
          onBotLlmStarted: () => {
            botFullTextRef.current = "";
            botSpokenWordsRef.current = "";
            botSpeechSegmentOffsetsRef.current.clear();
            botOutputSearchOffsetRef.current = 0;
            setActiveBotText("");
            setActiveBotSpokenText("");
          },
          onBotLlmText: (data: BotLLMTextData) => {
            botTextBufferRef.current += data.text;
            botFullTextRef.current += data.text;
            setActiveBotText(botFullTextRef.current);
          },
          onBotOutput: (data: BotOutputData) => {
            if (data.will_be_spoken === false || data.spoken === false) {
              return;
            }
            setSubtitleSpeaker("Suzanne");
            const fullText = botFullTextRef.current;
            const segmentText = data.text.trim();
            const findSegmentStart = () => {
              let segmentStart =
                data.segment_id === undefined
                  ? undefined
                  : botSpeechSegmentOffsetsRef.current.get(data.segment_id);
              if (segmentStart === undefined && segmentText) {
                segmentStart = fullText.indexOf(
                  segmentText,
                  botOutputSearchOffsetRef.current,
                );
                if (segmentStart < 0) {
                  segmentStart = fullText.indexOf(segmentText);
                }
                if (segmentStart >= 0) {
                  if (data.segment_id !== undefined) {
                    botSpeechSegmentOffsetsRef.current.set(
                      data.segment_id,
                      segmentStart,
                    );
                  }
                  botOutputSearchOffsetRef.current =
                    segmentStart + segmentText.length;
                } else {
                  segmentStart = undefined;
                }
              }
              return segmentStart;
            };
            if (data.spoken_progress) {
              const segmentStart = findSegmentStart();
              const spokenEnd =
                segmentStart === undefined
                  ? 0
                  : segmentStart + data.spoken_progress.accumulated_text.length;
              setActiveBotSpokenText(
                fullText.slice(0, Math.min(fullText.length, spokenEnd)),
              );
              return;
            }
            if (data.output_type === "word") {
              const word = data.text.trim();
              if (word) {
                const wordStart = fullText
                  .toLocaleLowerCase()
                  .indexOf(
                    word.toLocaleLowerCase(),
                    botOutputSearchOffsetRef.current,
                  );
                if (wordStart >= 0) {
                  const wordEnd = wordStart + word.length;
                  botOutputSearchOffsetRef.current = wordEnd;
                  botSpokenWordsRef.current = fullText.slice(0, wordEnd);
                  setActiveBotSpokenText(botSpokenWordsRef.current);
                }
              }
              return;
            }
            if (
              data.spoken_status === "in-progress" ||
              data.spoken_status === "completed"
            ) {
              const segmentStart = findSegmentStart();
              if (segmentStart !== undefined) {
                const spokenEnd = segmentStart + segmentText.length;
                setActiveBotSpokenText(fullText.slice(0, spokenEnd));
              }
            }
          },
          onBotLlmStopped: flushAssistantText,
          onUserTranscript: (data: TranscriptData) => {
            if (data.final) {
              appendLine("user", data.text);
              setActiveUserText(data.text);
              setSubtitleSpeaker("Vous");
            } else {
              setActiveUserText(data.text);
              setSubtitleSpeaker("Vous");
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
              if (conversationIdRef.current && linesRef.current.length > 0) {
                onTranscript(linesRef.current, conversationIdRef.current);
              }
              void clientRef.current?.disconnect().catch(() => undefined);
              stopCamera();
              setIsAgentSpeaking(false);
              setIsUserSpeaking(false);
              setActiveBotText("");
              setActiveBotSpokenText("");
              setActiveUserText("");
              setSubtitleSpeaker(null);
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
      await callSoundPromise;
      if (endingRef.current) {
        return;
      }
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
      setActiveBotSpokenText("");
      setActiveUserText("");
      setSubtitleSpeaker(null);
      onActiveChange(false);
      await clientRef.current?.disconnect().catch(() => undefined);
      clientRef.current = null;
      callSoundRef.current?.pause();
      if (callSoundRef.current) {
        callSoundRef.current.currentTime = 0;
      }
      stopCamera();
    }
  };

  function flushAssistantText() {
    appendLine("assistant", botTextBufferRef.current);
    botTextBufferRef.current = "";
  }

  const endCall = async () => {
    endingRef.current = true;
    flushAssistantText();
    await clientRef.current?.disconnect().catch(() => undefined);
    clientRef.current = null;
    callSoundRef.current?.pause();
    if (callSoundRef.current) {
      callSoundRef.current.currentTime = 0;
    }
    stopCamera();
    setIsAgentSpeaking(false);
    setIsUserSpeaking(false);
    setActiveBotText("");
    setActiveBotSpokenText("");
    setActiveUserText("");
    setSubtitleSpeaker(null);
    onActiveChange(false);
    setPhase("ended");
    if (conversationIdRef.current && linesRef.current.length > 0) {
      onTranscript(linesRef.current, conversationIdRef.current);
    }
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

  const activeSpeaker = subtitleSpeaker ?? "";
  const activePhrase = subtitleSpeaker === "Suzanne"
    ? activeBotText.trim()
    : subtitleSpeaker === "Vous"
      ? activeUserText.trim()
      : "";
  const activeSpokenPrefix = isAgentSpeaking && subtitleSpeaker === "Suzanne"
    ? activeBotSpokenText
    : isUserSpeaking && subtitleSpeaker === "Vous"
      ? activeUserText
      : "";
  const canStartCall = audioConsentGranted;

  return (
    <section
      ref={callRoomRef}
      aria-label="Visioconférence avec Suzanne"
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
      <audio
        ref={callSoundRef}
        src="/effect/call.mp3"
        preload="auto"
        aria-hidden="true"
        className="hidden"
      />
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
                SkillWokz. {opportunityId
                  ? "La transcription sera conservée pour le conseiller FNE. Ma caméra reste locale."
                  : "En mode Visio, l’image reste un aperçu local et n’est pas envoyée à l’agent."}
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
              <p className="text-sm font-semibold">{opportunityId ? "Présélection FNE en visio" : "Diagnostic FNE en visio"}</p>
              <p className="text-xs text-[#c5d2c9]">
                {isFullscreen && !opportunityId ? "Étape 2 sur 5 · " : ""}
                {phase === "live" ? "En direct avec Suzanne" : "Connexion à Suzanne…"}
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
            className={`relative mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-xl bg-[#0c2b1a] ${
              isFullscreen
                ? "min-h-0 max-w-[96rem]"
                : "min-h-72 sm:min-h-[min(65vh,44rem)]"
            }`}
          >
            <div className="flex min-h-0 w-full flex-1 items-center justify-center">
              <div className="flex flex-col items-center gap-1 sm:gap-3">
                <span
                  role="img"
                  aria-label={isAgentSpeaking ? "Suzanne parle" : "Suzanne est à l’écoute"}
                  className="relative grid size-12 place-items-center sm:size-14"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-1 rounded-full border-2 border-[#42dc82] ${
                      isAgentSpeaking ? "animate-ping opacity-70" : "opacity-30"
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border border-[#42dc82]/50"
                  />
                  <span
                    aria-hidden="true"
                    className="relative size-6 rounded-full bg-[#42dc82] shadow-[0_0_16px_4px_rgba(66,220,130,0.3)] sm:size-7"
                  />
                </span>
                <span className="text-base font-semibold sm:text-lg">Suzanne</span>
                <span className="text-center text-xs text-[#c5d2c9] sm:text-sm">
                  {isAgentSpeaking
                    ? "Suzanne parle…"
                    : isUserSpeaking
                      ? "À toi…"
                      : "À l’écoute"}
                </span>
              </div>
            </div>
            {hasCameraStream ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                aria-label="Aperçu local de ta caméra"
                className={`absolute right-3 top-3 h-32 w-24 rounded-lg border-2 bg-black object-cover shadow-lg transition-colors duration-200 sm:right-6 sm:top-6 sm:h-40 sm:w-32 xl:bottom-6 xl:top-auto xl:h-48 xl:w-36 ${
                  isUserSpeaking
                    ? "border-[#42dc82]/60"
                    : "border-white/30"
                }`}
              />
            ) : null}
            <span className="absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-white sm:left-6 sm:top-6 xl:bottom-3 xl:left-3 xl:top-auto">
              Ta caméra reste locale
            </span>
            {activePhrase ? (
              <div
                aria-live="polite"
                aria-label={`Sous-titres en direct · ${activeSpeaker}`}
                aria-atomic="false"
                className="relative z-10 mx-auto mb-3 mt-2 max-h-[min(30vh,12rem)] w-[calc(100%-1rem)] shrink-0 overflow-y-auto overscroll-contain rounded-xl bg-black/45 px-4 py-3 text-center text-base leading-7 text-white shadow-lg shadow-black/20 backdrop-blur-sm sm:max-h-[min(30vh,16rem)] sm:w-[min(88%,64rem)] xl:w-[min(68%,64rem)]"
              >
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a6e9bd]">
                  {activeSpeaker}
                </p>
                <p className="whitespace-pre-wrap break-words">
                  {renderHighlightedText(activePhrase, activeSpokenPrefix)}
                </p>
              </div>
            ) : null}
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
              Connexion à Suzanne…
            </div>
          )}
        </>
      )}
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
): { sessionId: string; wsUrl: string; conversationId: string } {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("sessionId" in payload) ||
    typeof payload.sessionId !== "string" ||
    !("wsUrl" in payload) ||
    typeof payload.wsUrl !== "string" ||
    !("conversationId" in payload) ||
    typeof payload.conversationId !== "string"
  ) {
    throw new Error("Le service vocal a retourné une session invalide.");
  }
  return {
    sessionId: payload.sessionId,
    wsUrl: payload.wsUrl,
    conversationId: payload.conversationId,
  };
}

function renderHighlightedText(text: string, spokenText: string) {
  const spokenEnd = Math.min(text.length, spokenText.trimEnd().length);
  let end = spokenEnd;
  while (end > 0 && /\s/u.test(text[end - 1])) {
    end -= 1;
  }

  let start = end;
  while (start > 0 && !/\s/u.test(text[start - 1])) {
    start -= 1;
  }
  if (start === end) {
    return text;
  }

  return (
    <>
      {text.slice(0, start)}
      <span
        key={`${start}-${end}-${text.slice(start, end)}`}
        className="rounded-sm bg-[#42dc82]/25 px-0.5 font-semibold text-[#8af3b0] ring-1 ring-[#42dc82]/50 motion-safe:animate-pulse"
      >
        {text.slice(start, end)}
      </span>
      {text.slice(end)}
    </>
  );
}
