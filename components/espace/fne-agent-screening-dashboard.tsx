"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InterviewAnalysis } from "@/components/espace/fne-agent-opportunity-applications";
import type { InterviewReport } from "@/lib/opportunity-interview-report";

type Application = {
  id: string;
  appliedAt: string;
  candidate: { name: string; email: string; city: string; targetRole: string };
  opportunity: {
    id: string; title: string; organizationName: string; city: string; type: "employment" | "training";
    screening: { enabled: boolean; mode: "chat" | "video"; criteria: { skill: string }[] } | null;
  };
  interview: { status: string; messages: { role: string; content: string }[]; report: InterviewReport | null } | null;
  videoAttempts: { id: string; number: number; status: string }[];
};

type Status = "direct" | "waiting" | "progress" | "analysis" | "ready";
const labels: Record<Status, string> = {
  direct: "Candidature directe", waiting: "À commencer", progress: "Entretien en cours",
  analysis: "Rapport à générer", ready: "Rapport disponible",
};

function getStatus(application: Application): Status {
  if (!application.opportunity.screening?.enabled) return "direct";
  if (!application.interview) return "waiting";
  if (application.interview.status !== "completed") return "progress";
  return application.interview.report ? "ready" : "analysis";
}

export function FneAgentScreeningDashboard() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offer, setOffer] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);

  async function reload() {
    try {
      const response = await fetch("/api/fne-agent/opportunities/applications", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Chargement impossible.");
      setApplications(result.applications);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Chargement impossible.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/fne-agent/opportunities/applications", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Chargement impossible.");
        if (active) setApplications(result.applications);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Chargement impossible.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);
  const offers = useMemo(() => Array.from(new Map(applications.map((item) => [item.opportunity.id, item.opportunity])).values()), [applications]);
  const scoped = applications.filter((item) => offer === "all" || item.opportunity.id === offer);
  const filtered = scoped.filter((item) => {
    const matches = [item.candidate.name, item.candidate.email, item.candidate.targetRole, item.opportunity.title]
      .join(" ").toLocaleLowerCase("fr").includes(query.trim().toLocaleLowerCase("fr"));
    return matches && (status === "all" || getStatus(item) === status);
  });
  const selected = applications.find((item) => item.id === selectedId);
  const selectedOffer = offers.find((item) => item.id === offer);
  const comparable = filtered.filter((item) => item.interview?.report);

  function updateReport(id: string, report: InterviewReport) {
    setApplications((items) => items.map((item) => item.id === id && item.interview
      ? { ...item, interview: { ...item.interview, report } } : item));
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Tableau de présélection</h2>
        <Button variant="outline" disabled={loading} onClick={() => {
          setLoading(true);
          setError("");
          void reload();
        }}>Actualiser</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-sm font-medium">Offre
          <select className="w-full rounded-md border bg-white p-2" value={offer} onChange={(event) => { setOffer(event.currentTarget.value); setCompare(false); }}>
            <option value="all">Toutes les offres</option>
            {offers.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.organizationName}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">État
          <select className="w-full rounded-md border bg-white p-2" value={status} onChange={(event) => setStatus(event.currentTarget.value)}>
            <option value="all">Tous les états</option>
            {(Object.keys(labels) as Status[]).map((key) => <option key={key} value={key}>{labels[key]}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">Recherche
          <Input value={query} placeholder="Nom, métier, offre…" onChange={(event) => setQuery(event.currentTarget.value)} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(Object.keys(labels) as Status[]).map((key) => (
          <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(status === key ? "all" : key)}
            className={`rounded-lg border p-3 text-left text-sm ${status === key ? "border-[#087a49] bg-[#eaf9ef]" : "bg-white"}`}>
            <span className="block text-xl font-semibold">{scoped.filter((item) => getStatus(item) === key).length}</span>
            {labels[key]}
          </button>
        ))}
      </div>
      {loading ? <p role="status">Chargement des candidatures…</p> : error ? <p role="alert" className="text-red-700">{error}</p> : <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-[#526258]">{filtered.length} candidature(s) affichée(s)</p>
          <Button variant="outline" disabled={!selectedOffer || comparable.length < 2} onClick={() => setCompare(!compare)}>
            {compare ? "Masquer la comparaison" : "Comparer les rapports de l’offre"}
          </Button>
        </div>
        {compare && selectedOffer ? (
          <div className="overflow-x-auto rounded-lg border bg-white p-3">
            <h3 className="mb-3 font-semibold">Comparaison · {selectedOffer.title}</h3>
            <table className="w-full text-left text-sm">
              <thead><tr><th className="p-2">Candidat</th>{selectedOffer.screening?.criteria.map((criterion, index) => <th key={index} className="p-2">{criterion.skill}</th>)}</tr></thead>
              <tbody>{comparable.map((item) => <tr key={item.id} className="border-t">
                <th className="p-2">{item.candidate.name}</th>
                {selectedOffer.screening?.criteria.map((criterion, index) => {
                  const evidence = item.interview?.report?.competencies.find((entry) => entry.skill === criterion.skill);
                  return <td key={index} className="p-2">{evidence?.assessment === "documented" ? "Déclarée avec éléments" : evidence?.assessment === "to_clarify" ? "À clarifier" : "Non abordée"}</td>;
                })}
              </tr>)}</tbody>
            </table>
            <p className="mt-2 text-xs text-[#526258]">Comparaison des déclarations par compétence, sans classement automatique.</p>
          </div>
        ) : null}
        {filtered.length === 0 ? <p className="rounded-lg border p-4 text-sm">Aucune candidature ne correspond aux filtres.</p> : (
          <div className="space-y-2">
            {filtered.map((item) => (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4">
                <div className="space-y-1">
                  <h3 className="font-semibold">{item.candidate.name}</h3>
                  <p className="text-sm text-[#526258]">{item.opportunity.title} · {item.candidate.city || "Ville non renseignée"}</p>
                  <p className="text-xs text-[#526258]">{labels[getStatus(item)]} · Reçue le {new Intl.DateTimeFormat("fr-FR").format(new Date(item.appliedAt))}</p>
                </div>
                <Button variant="outline" onClick={() => setSelectedId(item.id)}>Ouvrir le dossier</Button>
              </article>
            ))}
          </div>
        )}
      </>}
      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelectedId(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          {selected ? <>
            <DialogHeader><DialogTitle>{selected.candidate.name}</DialogTitle><DialogDescription>{selected.opportunity.title} · {labels[getStatus(selected)]}</DialogDescription></DialogHeader>
            <p className="text-sm">{selected.candidate.targetRole} · {selected.candidate.city || "Ville non renseignée"}</p>
            <a className="text-sm text-[#087a49] underline" href={`mailto:${selected.candidate.email}`}>{selected.candidate.email}</a>
            <InterviewAnalysis key={selected.id} applicationId={selected.id} initialReport={selected.interview?.report ?? null}
              completed={selected.interview?.status === "completed"} onReport={(report) => updateReport(selected.id, report)} />
            {selected.interview?.messages.length ? <details className="rounded-md border p-3">
              <summary className="cursor-pointer font-semibold">Transcription complète</summary>
              {selected.interview.messages.map((message, index) => <p key={index} className="mt-2 text-sm"><strong>{message.role === "assistant" ? "Suzanne" : "Candidat"} · </strong>{message.content}</p>)}
            </details> : null}
            {selected.videoAttempts.length ? <p className="text-sm">Tentatives vidéo utilisées · {selected.videoAttempts.length}</p> : null}
          </> : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
