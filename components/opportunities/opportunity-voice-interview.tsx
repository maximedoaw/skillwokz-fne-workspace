"use client";

import { useEffect, useRef, useState } from "react";
import { PipecatClient, type BotLLMTextData, type TranscriptData } from "@pipecat-ai/client-js";
import { WebSocketTransport } from "@pipecat-ai/websocket-transport";
import { Button } from "@/components/ui/button";

type Line = { role: "user" | "assistant"; content: string };

export function OpportunityVoiceInterview({ opportunityId, onSaved, onCancel, remainingAttempts }: {
  opportunityId: string; onSaved: () => void; onCancel: () => void; remainingAttempts: number;
}) {
  const client = useRef<PipecatClient | null>(null);
  const camera = useRef<MediaStream | null>(null);
  const preview = useRef<HTMLVideoElement | null>(null);
  const lines = useRef<Line[]>([]);
  const bot = useRef("");
  const attempt = useRef("");
  const [phase, setPhase] = useState<"idle" | "connecting" | "live" | "saving" | "unsaved">("idle");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState<Line[]>([]);

  useEffect(() => () => {
    void client.current?.disconnect().catch(() => undefined);
    camera.current?.getTracks().forEach((track) => track.stop());
  }, []);

  function append(line: Line) {
    if (!line.content.trim()) return;
    lines.current.push({ ...line, content: line.content.trim().slice(0, 4000) });
    setTranscript([...lines.current]);
  }

  function flushBot() {
    if (bot.current.trim()) append({ role: "assistant", content: bot.current });
    bot.current = "";
  }

  async function call(action: string, messages?: Line[]) {
    const response = await fetch(`/api/opportunities/${encodeURIComponent(opportunityId)}/interview`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, messages, attemptId: attempt.current }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Le service vocal est indisponible.");
    return data as { sessionId: string; wsUrl: string; attemptId: string };
  }

  async function start() {
    setPhase("connecting");
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Caméra indisponible dans ce navigateur.");
      camera.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (preview.current) preview.current.srcObject = camera.current;
      const session = await call("voice-start");
      attempt.current = session.attemptId;
      lines.current = [];
      bot.current = "";
      setTranscript([]);
      const connection = new PipecatClient({
        transport: new WebSocketTransport(), enableMic: true, enableCam: false,
        callbacks: {
          onBotLlmText: (data: BotLLMTextData) => { bot.current += data.text; },
          onBotLlmStopped: flushBot,
          onUserTranscript: (data: TranscriptData) => { if (data.final) append({ role: "user", content: data.text }); },
          onDisconnected: () => setPhase("unsaved"),
        },
      });
      client.current = connection;
      await connection.connect({ wsUrl: session.wsUrl });
      setPhase("live");
    } catch (caught) {
      void client.current?.disconnect().catch(() => undefined);
      camera.current?.getTracks().forEach((track) => track.stop());
      setError(caught instanceof Error ? caught.message : "Connexion vocale impossible.");
      setPhase(lines.current.length ? "unsaved" : "idle");
    }
  }

  async function save() {
    setPhase("saving");
    setError("");
    await client.current?.disconnect().catch(() => undefined);
    client.current = null;
    camera.current?.getTracks().forEach((track) => track.stop());
    flushBot();
    try {
      if (!lines.current.some((line) => line.role === "user")) throw new Error("Aucune réponse transcrite. Réessaie une nouvelle tentative si disponible.");
      if (lines.current.length > 100) throw new Error("La transcription dépasse 100 messages. Contacte le conseiller FNE.");
      await call("voice-save", lines.current);
      lines.current = [];
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Transcription non enregistrée.");
      setPhase("unsaved");
    }
  }

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">Entretien avec Suzanne</h2>
      {phase === "idle" ? <>
        <p className="text-sm">Tentatives restantes · {remainingAttempts}. Seule la transcription sera conservée. La caméra sert à ton aperçu local.</p>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.currentTarget.checked)} /> J’accepte l’échange oral et la conservation de sa transcription.</label>
        <Button disabled={!consent || remainingAttempts < 1} onClick={() => void start()}>Démarrer l’entretien vidéo</Button>
        <Button variant="outline" onClick={onCancel}>Retour</Button>
      </> : null}
      {phase === "connecting" ? <p role="status">Connexion à Suzanne…</p> : null}
      <video ref={preview} autoPlay muted playsInline className={phase === "live" ? "w-full max-w-sm rounded-lg" : "hidden"} />
      {(phase === "live" || phase === "unsaved" || phase === "saving") ? <>
        <p role="status">{phase === "live" ? "Suzanne est en ligne." : "Transcription à enregistrer."}</p>
        <div className="max-h-64 space-y-2 overflow-y-auto text-sm" aria-live="polite">
          {transcript.map((line, index) => <p key={index}><strong>{line.role === "assistant" ? "Suzanne" : "Toi"} · </strong>{line.content}</p>)}
        </div>
        <Button disabled={phase === "saving"} onClick={() => void save()}>{phase === "live" ? "Arrêter et enregistrer la transcription" : "Enregistrer la transcription"}</Button>
        {phase === "unsaved" ? <Button variant="outline" onClick={onCancel}>Abandonner cette tentative</Button> : null}
      </> : null}
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </section>
  );
}
