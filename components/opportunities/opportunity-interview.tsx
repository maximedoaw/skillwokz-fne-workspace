"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { workspacePaths } from "@/lib/routes";
import { OpportunityVoiceInterview } from "@/components/opportunities/opportunity-voice-interview";

type Interview = {
  messages: { role: "user" | "assistant"; content: string }[];
  status: "in_progress" | "completed";
  mode: "chat" | "video";
  deadline: string | null;
  remainingAttempts: number;
};

export function OpportunityInterview({ opportunityId }: { opportunityId: string }) {
  const [interview, setInterview] = useState<Interview | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [voice, setVoice] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!interview?.deadline) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [interview?.deadline]);
  const secondsLeft = interview?.deadline && now ? Math.max(0, Math.ceil((Date.parse(interview.deadline) - now) / 1000)) : null;

  async function request(action: "start" | "message" | "finish", content?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/opportunities/${encodeURIComponent(opportunityId)}/interview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, content }),
      });
      const result = await response.json() as Interview & { error?: string };
      if (!response.ok) throw new Error(result.error || "Impossible de poursuivre l’entretien.");
      setInterview(result);
      if (action === "message") setAnswer("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (answer.trim()) void request("message", answer.trim());
  }

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4 sm:p-8">
      <Link href={workspacePaths.beneficiaryOpportunities} className="text-sm text-[#087a49] underline">Retour aux offres</Link>
      <header>
        <h1 className="text-2xl font-semibold">Entretien de présélection avec Suzanne</h1>
        <p className="mt-2 text-sm text-[#526258]">Échange sur les compétences du poste. Le conseiller FNE examinera tes réponses.</p>
      </header>
      {!interview ? (
        <section className="space-y-4 rounded-lg border p-5">
          <p>Suzanne est une assistante IA. Tes réponses seront enregistrées pour la présélection et pourront être consultées par le conseiller FNE.</p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.currentTarget.checked)} />
            J’accepte de commencer ou reprendre cet entretien.
          </label>
          <Button disabled={!consent || busy} onClick={() => void request("start")}>{busy ? "Chargement…" : "Commencer ou reprendre"}</Button>
        </section>
      ) : voice ? (
        <OpportunityVoiceInterview opportunityId={opportunityId} remainingAttempts={interview.remainingAttempts} onCancel={() => {
          setVoice(false);
          void request("start");
        }} onSaved={() => {
          setVoice(false);
          void request("start");
        }} />
      ) : (
        <section className="space-y-4 rounded-lg border p-4">
          <div className="space-y-3" aria-live="polite">
            {interview.messages.map((message, index) => (
              <div key={index} className={`rounded-lg p-3 text-sm ${message.role === "assistant" ? "bg-[#eaf9ef]" : "bg-slate-100"}`}>
                <p className="mb-1 font-semibold">{message.role === "assistant" ? "Suzanne" : "Toi"}</p>
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            ))}
          </div>
          {interview.status === "completed" ? (
            <div className="space-y-3">
              <p role="status">Entretien terminé. Tes réponses sont enregistrées.</p>
              <Button render={<Link href={workspacePaths.beneficiaryFollowUp} />} className="bg-[#087a49] text-white">
                Retour au suivi
              </Button>
            </div>
          ) : interview.mode === "video" ? (
            <div className="space-y-3">
              <p>Entretien vidéo · {interview.remainingAttempts} tentative(s) restante(s).</p>
              <Button disabled={busy || interview.remainingAttempts < 1} onClick={() => setVoice(true)}>Préparer une tentative vidéo</Button>
              <Button variant="outline" disabled={busy} onClick={() => void request("finish")}>Terminer l’entretien</Button>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={send}>
              {secondsLeft !== null ? <p role="timer" className="text-sm">Temps restant · {Math.floor(secondsLeft / 60)} min {secondsLeft % 60} s</p> : null}
              <Textarea aria-label="Ta réponse" placeholder="Écris ta réponse ou demande une reformulation…" maxLength={4000} value={answer} onChange={(event) => setAnswer(event.currentTarget.value)} />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy || !answer.trim() || secondsLeft === 0}>{busy ? "En cours…" : "Envoyer"}</Button>
                <Button type="button" variant="outline" disabled={busy || !interview.messages.some((message) => message.role === "user")} onClick={() => void request("finish")}>Terminer l’échange</Button>
              </div>
            </form>
          )}
        </section>
      )}
      {error ? <p role="alert" className="text-red-700">{error}</p> : null}
    </main>
  );
}
