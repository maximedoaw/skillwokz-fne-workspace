"use client";

import { useState } from "react";
import { notify } from "@/lib/toast-notifications";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type Target = { id: string; name: string; function: string; activeCount: number };

export function FneTransferRequest({ assignmentId, initialRequest = null }: {
  assignmentId: string; initialRequest?: { status: string; note: string | null } | null;
}) {
  const [open, setOpen] = useState(false);
  const [targets, setTargets] = useState<Target[]>([]);
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<{ status: string; note: string | null } | null>(initialRequest);
  const url = `/api/fne-agent/assignments/${encodeURIComponent(assignmentId)}/transfer`;

  async function show() {
    setOpen(true); setBusy(true); setError(""); setTarget(""); setReason(""); setFile(null); setTargets([]);
    try {
      const response = await fetch(url, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Destinataires indisponibles.");
      setTargets(result.targets);
      setLatest(result.latest);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Chargement impossible."); }
    finally { setBusy(false); }
  }

  async function submit() {
    setBusy(true); setError("");
    try {
      if (file && (file.type !== "application/pdf" || file.size > 2_000_000)) throw new Error("Choisis un PDF de 2 Mo maximum.");
      const attachmentBase64 = file ? await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
        reader.onerror = reject;
        reader.readAsDataURL(file);
      }) : undefined;
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId: target, justification: reason, attachmentName: file?.name, attachmentBase64 }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Envoi impossible.");
      setOpen(false);
      setLatest({ status: "pending", note: null });
      window.dispatchEvent(new Event("fne-transfers-changed"));
      notify("success", "Demande transmise au chef d’agence pour étude.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Envoi impossible."); }
    finally { setBusy(false); }
  }

  return <>
    {latest?.status === "pending" ? <p role="status" className="text-sm text-[#17643d]">Demande transmise au chef d’agence pour validation.</p> : null}
    <Button variant="outline" onClick={() => void show()}>{latest?.status === "pending" ? "Consulter la demande" : "Transférer au chef d’agence"}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader><DialogTitle>Soumettre au chef d’agence</DialogTitle><DialogDescription>Le chef d’agence étudiera ton message et validera ou refusera la réaffectation proposée.</DialogDescription></DialogHeader>
        {latest ? <p className="text-sm">{latest.status === "pending" ? "Demande déjà en attente de validation." : latest.status === "rejected" ? "Dernière demande refusée." : "Dernière demande validée."} {latest.note}</p> : null}
        <label className="space-y-1 text-sm">Agent destinataire
          <select className="w-full rounded-md border p-2" value={target} onChange={(event) => setTarget(event.currentTarget.value)}>
            <option value="">Choisir un agent</option>
            {targets.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.function} · {item.activeCount} dossier(s) actif(s)</option>)}
          </select>
        </label>
        {!busy && !targets.length ? <p className="text-sm">Aucun agent compatible disponible dans cette agence.</p> : null}
        <label className="space-y-1 text-sm">Message justificatif au chef d’agence
          <Textarea value={reason} maxLength={3000} onChange={(event) => setReason(event.currentTarget.value)} placeholder="Explique le motif et les éléments utiles au chef d’agence." />
        </label>
        <label className="space-y-1 text-sm">Justificatif PDF facultatif, 2 Mo maximum
          <input type="file" accept="application/pdf" onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)} />
        </label>
        {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
        <Button disabled={busy || latest?.status === "pending" || !target || reason.trim().length < 10} onClick={() => void submit()}>{busy ? "En cours…" : "Transmettre la demande"}</Button>
      </DialogContent>
    </Dialog>
  </>;
}
