"use client";

import { useCallback, useState } from "react";
import { BeneficiaryDiagnosticVoice } from "@/components/espace/beneficiary-diagnostic-voice";
import type { DiagnosticMessage } from "@/components/espace/beneficiary-diagnostic-types";
import { Button } from "@/components/ui/button";

const ignoreUpdate = () => {};

export function OpportunityVoiceInterview({ opportunityId, onSaved, onCancel, remainingAttempts }: {
  opportunityId: string; onSaved: () => void; onCancel: () => void; remainingAttempts: number;
}) {
  const [pending, setPending] = useState<{ messages: DiagnosticMessage[]; attemptId: string } | null>(null);
  const [active, setActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const receiveTranscript = useCallback((messages: DiagnosticMessage[], attemptId: string) => {
    setPending({ messages, attemptId });
  }, []);

  async function save() {
    if (!pending || saving) return;
    setSaving(true);
    setError("");
    try {
      if (!pending.messages.some((message) => message.role === "user")) {
        throw new Error("Aucune réponse transcrite dans cette tentative.");
      }
      const response = await fetch(`/api/opportunities/${encodeURIComponent(opportunityId)}/interview`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "voice-save", attemptId: pending.attemptId,
          messages: pending.messages.map(({ role, content }) => ({ role, content })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Transcription non enregistrée.");
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Transcription non enregistrée.");
    } finally { setSaving(false); }
  }

  return (
    <section className="space-y-4">
      <p className="text-sm text-[#526258]">Entretien de présélection · {remainingAttempts} tentative(s) restante(s)</p>
      {pending ? (
        <div className="space-y-3 rounded-lg border p-4">
          <h2 className="font-semibold">Enregistrer la transcription</h2>
          <p className="text-sm">L’appel est terminé. Enregistre les échanges pour les transmettre au conseiller FNE.</p>
          <div className="max-h-64 space-y-2 overflow-y-auto text-sm">
            {pending.messages.map((message) => <p key={message.id}><strong>{message.role === "assistant" ? "Suzanne" : "Toi"} · </strong>{message.content}</p>)}
          </div>
          <Button disabled={saving} onClick={() => void save()}>{saving ? "Enregistrement…" : "Enregistrer la transcription"}</Button>
          <Button variant="outline" disabled={saving} onClick={onCancel}>Abandonner cette tentative</Button>
        </div>
      ) : remainingAttempts > 0 ? (
        <BeneficiaryDiagnosticVoice opportunityId={opportunityId} includeCvContext={false} contextMessages={[]}
          onTranscript={receiveTranscript} onTranscriptUpdate={ignoreUpdate} onActiveChange={setActive} />
      ) : <p role="status">Aucune tentative restante.</p>}
      {!active && !pending ? <Button variant="outline" onClick={onCancel}>Retour à l’entretien</Button> : null}
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </section>
  );
}
