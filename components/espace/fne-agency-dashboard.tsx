"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Transfer = { id: string; candidateName: string; requesterName: string; targetName: string; justification: string;
  attachmentName: string | null; status: "pending" | "approved" | "rejected"; reviewNote: string | null; createdAt: string };
type Overview = { agency: string; total: number; completed: number; active: number; page: number; pageCount: number;
  cases: { id: string; candidateName: string; agentName: string; status: string; decision: string | null }[]; requests: Transfer[] };

export function FneAgencyDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/fne-agency/overview?page=${page}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Chargement impossible.");
        if (!controller.signal.aborted) setData(result as Overview);
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Chargement impossible.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void load();
    return () => controller.abort();
  }, [page, refresh]);

  function reload(next = page) {
    setError(""); setLoading(true); setPage(next); setRefresh((value) => value + 1);
  }
  async function decide(id: string, decision: "approved" | "rejected") {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/fne-agency/transfers/${encodeURIComponent(id)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: notes[id] || "" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Décision non enregistrée.");
      reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Décision non enregistrée."); }
    finally { setBusy(false); }
  }
  const statusLabel = (status: string) => status === "approved" ? "Validée" : status === "rejected" ? "Refusée" : "À examiner";
  return <>
    <header className="space-y-2">
      <p className="text-sm font-semibold text-[#087a49]">Espace chef d’agence FNE</p>
      <h1 className="text-2xl font-semibold">Tableau de bord de l’agence</h1>
      <p className="text-sm text-[#526258]">{data?.agency || "Chargement de l’agence"}</p>
    </header>
    {error ? <p role="alert" className="text-red-700">{error}</p> : null}
    <Button variant="outline" disabled={loading || busy} onClick={() => reload()}>Actualiser</Button>
    {loading && !data ? <p role="status">Chargement…</p> : null}
    {data ? <>
      <section className="grid gap-3 sm:grid-cols-3">
        {[["Dossiers de l’agence", data.total], ["En cours", data.active], ["Revues terminées", data.completed]].map(([label, value]) => (
          <Card key={label}><CardContent className="p-4"><p className="text-sm">{label}</p><p className="text-3xl font-semibold">{value}</p></CardContent></Card>
        ))}
      </section>
      <Card>
        <CardHeader><CardTitle>Demandes de transfert</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.requests.length ? data.requests.map((request) => (
            <article key={request.id} className="space-y-2 rounded-lg border p-4">
              <h3 className="font-semibold">{request.candidateName} · {statusLabel(request.status)}</h3>
              <p className="text-sm">{request.requesterName} → {request.targetName}</p>
              <p className="whitespace-pre-wrap text-sm">{request.justification}</p>
              {request.attachmentName ? <a className="text-sm text-[#087a49] underline" href={`/api/fne-agency/transfers/${request.id}`}>Télécharger le justificatif PDF</a> : null}
              {request.status === "pending" ? <>
                <Textarea aria-label="Motif de décision" placeholder="Motif du refus ou commentaire" maxLength={2000}
                  value={notes[request.id] || ""} onChange={(event) => { const value = event.currentTarget.value; setNotes((current) => ({ ...current, [request.id]: value })); }} />
                <div className="flex gap-2">
                  <Button disabled={busy} onClick={() => void decide(request.id, "approved")}>Valider</Button>
                  <Button variant="outline" disabled={busy || !notes[request.id]?.trim()} onClick={() => void decide(request.id, "rejected")}>Refuser</Button>
                </div>
              </> : request.reviewNote ? <p className="text-sm">Motif · {request.reviewNote}</p> : null}
            </article>
          )) : <p className="text-sm">Aucune demande de transfert.</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Dossiers traités dans l’agence</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.cases.length ? data.cases.map((item) => (
            <div key={item.id} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm">
              <div><p className="font-semibold">{item.candidateName}</p><p>{item.agentName}</p></div>
              <p>{item.status === "assigned" ? "En cours" : item.decision === "approved" ? "Validé" : "Revue terminée"}</p>
            </div>
          )) : <p className="text-sm">Aucun dossier attribué à cette agence.</p>}
          <nav aria-label="Pagination des dossiers" className="flex items-center justify-between gap-2">
            <Button variant="outline" disabled={loading || data.page <= 1} onClick={() => reload(data.page - 1)}>Précédent</Button>
            <span className="text-sm">Page {data.page} sur {data.pageCount}</span>
            <Button variant="outline" disabled={loading || data.page >= data.pageCount} onClick={() => reload(data.page + 1)}>Suivant</Button>
          </nav>
        </CardContent>
      </Card>
    </> : null}
    <Link href="/onboarding?mode=edit" className="text-sm text-[#087a49] underline">Modifier mon profil</Link>
  </>;
}
