"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, FolderOpen, RefreshCw, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type Agent = { id: string; name: string; function: string | null; assigned: number; active: number; reviewed: number };
type Transfer = { id: string; candidateName: string; requesterName: string; targetName: string; justification: string;
  attachmentName: string | null; status: "pending" | "approved" | "rejected"; reviewNote: string | null };
type Overview = { agency: string; total: number; page: number; pageCount: number; selectedAgent: string | null;
  agents: Agent[]; cases: { id: string; candidateName: string; agentName: string; status: string; decision: string | null; selectedReview: string | null }[];
  requests: Transfer[] };

async function readAgencyResponse(response: Response): Promise<Record<string, unknown>> {
  const body = await response.text();
  let result: unknown;
  try {
    result = body.trim() ? JSON.parse(body) : null;
  } catch {
    result = null;
  }
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new Error("Réponse du serveur vide ou illisible (HTTP " + response.status + "). Actualise la page.");
  }
  const data = result as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(typeof data.error === "string" ? data.error : "La demande a échoué (HTTP " + response.status + ").");
  }
  return data;
}

function caseStatus(status: string, decision: string | null) {
  if (status === "assigned") return "En cours";
  if (decision === "approved") return "Validé";
  if (decision === "needs_documents") return "Pièces demandées";
  return status === "completed" ? "Revue terminée" : "En attente";
}

export function FneAgencyDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [page, setPage] = useState(1);
  const [agent, setAgent] = useState<string | null>(null);
  const [tab, setTab] = useState<"cases" | "transfers">("cases");
  const [search, setSearch] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    function onTransferChange() { setRefresh((value) => value + 1); }
    window.addEventListener("fne-transfers-changed", onTransferChange);
    return () => window.removeEventListener("fne-transfers-changed", onTransferChange);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const params = new URLSearchParams({ page: String(page) });
        if (agent) params.set("agent", agent);
        const response = await fetch("/api/fne-agency/overview?" + params, { cache: "no-store", signal: controller.signal });
        const result = await readAgencyResponse(response);
        if (!Array.isArray(result.cases) || !Array.isArray(result.requests) || !Array.isArray(result.agents) ||
          typeof result.page !== "number" || typeof result.pageCount !== "number") {
          throw new Error("Le tableau de bord reçu est incomplet. Actualise la page.");
        }
        if (!controller.signal.aborted) setData(result as Overview);
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Chargement impossible.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [page, agent, refresh]);

  function reload(next = page) {
    setError(""); setLoading(true); setPage(next); setRefresh((value) => value + 1);
  }
  function selectAgent(id: string | null) {
    setAgent(id); setTab("cases"); reload(1);
  }
  async function decide(id: string, decision: "approved" | "rejected") {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/fne-agency/transfers/" + encodeURIComponent(id), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: notes[id] || "" }),
      });
      const result = await readAgencyResponse(response);
      if (result.success !== true) throw new Error("La décision n’a pas été confirmée. Actualise la liste.");
      reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Décision non confirmée. Actualise la liste.");
    } finally { setBusy(false); }
  }

  const selected = data?.agents.find((item) => item.id === agent);
  const visibleAgents = data?.agents.filter((item) => (item.name + " " + (item.function || "")).toLocaleLowerCase("fr")
    .includes(search.trim().toLocaleLowerCase("fr"))) ?? [];
  const pending = data?.requests.filter((item) => item.status === "pending").length ?? 0;

  return <div className="space-y-6 text-[#17241c]">
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dce3dc] pb-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#39704d]">Espace chef d’agence</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Pilotage de l’agence</h1>
        <p className="mt-1 text-sm text-[#536358]">{data?.agency || "Tableau de bord de l’agence"}</p>
      </div>
      <Button variant="outline" disabled={loading || busy} onClick={() => reload()}>
        <RefreshCw size={16} aria-hidden="true" /> Actualiser
      </Button>
    </header>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {loading && !data && <p role="status" className="rounded-xl bg-white p-5">Chargement du tableau de bord…</p>}
    {data && <>
      <section aria-label="Vue d’ensemble" className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Agents de l’agence", value: data.agents.length, Icon: Users },
          { label: "Dossiers suivis", value: data.total, Icon: FolderOpen },
          { label: "Transferts à examiner", value: pending, Icon: ClipboardList },
        ].map(({ label, value, Icon }) => <div key={label} className="rounded-2xl border border-[#dce3dc] bg-white p-5">
          <Icon size={19} className="text-[#39704d]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#536358]">{label}</p>
          <p className="mt-1 text-3xl font-semibold">{value}</p>
        </div>)}
      </section>
      <div className="grid items-start gap-5 xl:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-[#dce3dc] bg-white p-4">
          <h2 className="text-lg font-semibold">Agents de l’agence</h2>
          <p className="mt-1 text-sm text-[#536358]">Sélectionne un agent pour consulter ses dossiers.</p>
          <label className="mt-4 flex items-center gap-2 rounded-lg border border-[#dce3dc] px-3 py-2">
            <Search size={16} className="text-[#536358]" aria-hidden="true" />
            <span className="sr-only">Rechercher un agent</span>
            <input value={search} onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Rechercher un agent" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <div className="mt-4 space-y-2">
            <button type="button" aria-pressed={!agent && tab === "cases"} onClick={() => selectAgent(null)}
              className={"w-full rounded-xl border p-3 text-left text-sm font-medium " + (!agent && tab === "cases" ? "border-[#398654] bg-[#eaf7ed]" : "border-[#dce3dc]")}>
              Tous les agents
            </button>
            {visibleAgents.map((item) => <button type="button" key={item.id} aria-pressed={agent === item.id}
              onClick={() => selectAgent(item.id)}
              className={"w-full rounded-xl border p-3 text-left " + (agent === item.id ? "border-[#398654] bg-[#eaf7ed]" : "border-[#dce3dc] hover:bg-[#f4f8f4]")}>
              <span className="block font-semibold">{item.name}</span>
              <span className="mt-1 block text-xs text-[#536358]">{item.function || "Fonction non renseignée"}</span>
              <span className="mt-2 block text-xs text-[#39704d]">{item.active} en cours · {item.reviewed} examinés</span>
            </button>)}
            {!visibleAgents.length && <p className="text-sm text-[#536358]">Aucun agent correspondant.</p>}
          </div>
        </aside>
        <section className="min-w-0 rounded-2xl border border-[#dce3dc] bg-white p-4 sm:p-6">
          <div className="flex flex-wrap gap-2 border-b border-[#dce3dc] pb-4">
            <Button variant={tab === "cases" ? "default" : "outline"} onClick={() => setTab("cases")}>Dossiers</Button>
            <Button variant={tab === "transfers" ? "default" : "outline"} onClick={() => setTab("transfers")}>Demandes de transfert ({pending})</Button>
          </div>
          {tab === "cases" ? <>
            <h2 className="mt-5 text-xl font-semibold">{selected ? "Dossiers de " + selected.name : "Dossiers de l’agence"}</h2>
            <p className="mt-1 text-sm text-[#536358]">Dossiers attribués ou ayant fait l’objet d’une revue par les agents sélectionnés.</p>
            {loading ? <p role="status" className="py-4 text-sm">Chargement des dossiers…</p> : data.selectedAgent === agent && <>
              <div className="mt-4 space-y-3">
                {data.cases.map((item) => <article key={item.id} className="rounded-xl border border-[#dce3dc] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="text-xs text-[#536358]">Bénéficiaire</p><h3 className="font-semibold">{item.candidateName}</h3></div>
                    <span className="rounded-full bg-[#eaf7ed] px-3 py-1 text-xs font-medium text-[#24613a]">{caseStatus(item.status, item.decision)}</span>
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-sm text-[#536358]"><ArrowRight size={15} aria-hidden="true" /> Agent actuellement chargé du dossier</p>
                  <p className="text-sm font-medium">{item.agentName}</p>
                  {selected && item.selectedReview && <p className="mt-2 text-sm text-[#39704d]">
                    Dernière revue de {selected.name} · {item.selectedReview === "approved" ? "Validé" : "Pièces demandées"}
                  </p>}
                </article>)}
                {!data.cases.length && <p className="text-sm text-[#536358]">Aucun dossier pour cette sélection.</p>}
              </div>
              <nav aria-label="Pagination des dossiers" className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <Button variant="outline" disabled={data.page <= 1} onClick={() => reload(data.page - 1)}>Précédent</Button>
                <span className="text-sm">Page {data.page} sur {data.pageCount}</span>
                <Button variant="outline" disabled={data.page >= data.pageCount} onClick={() => reload(data.page + 1)}>Suivant</Button>
              </nav>
            </>}
          </> : <>
            <h2 className="mt-5 text-xl font-semibold">Demandes de transfert</h2>
            <div className="mt-4 space-y-3">
              {data.requests.map((request) => <article key={request.id} className="space-y-3 rounded-xl border border-[#dce3dc] p-4">
                <h3 className="font-semibold">Bénéficiaire · {request.candidateName}</h3>
                <p className="text-sm">Agent demandeur · {request.requesterName}</p>
                <p className="text-sm">Agent destinataire · {request.targetName}</p>
                <p className="whitespace-pre-wrap text-sm text-[#536358]">{request.justification}</p>
                {request.attachmentName && <a className="text-sm text-[#087a49] underline" href={"/api/fne-agency/transfers/" + request.id}>Télécharger le justificatif PDF</a>}
                {request.status === "pending" ? <>
                  <Textarea aria-label="Motif de décision" placeholder="Motif du refus ou commentaire" maxLength={2000}
                    value={notes[request.id] || ""} onChange={(event) => {
                      const value = event.currentTarget.value;
                      setNotes((current) => ({ ...current, [request.id]: value }));
                    }} />
                  <div className="flex gap-2">
                    <Button disabled={busy} onClick={() => void decide(request.id, "approved")}>Valider</Button>
                    <Button variant="outline" disabled={busy || !notes[request.id]?.trim()} onClick={() => void decide(request.id, "rejected")}>Refuser</Button>
                  </div>
                </> : <p className="text-sm">{request.status === "approved" ? "Validée" : "Refusée"}{request.reviewNote ? " · " + request.reviewNote : ""}</p>}
              </article>)}
              {!data.requests.length && <p className="text-sm text-[#536358]">Aucune demande de transfert.</p>}
            </div>
          </>}
        </section>
      </div>
    </>}
    <Link href="/onboarding?mode=edit" className="inline-block text-sm text-[#087a49] underline">Modifier mon profil</Link>
  </div>;
}
