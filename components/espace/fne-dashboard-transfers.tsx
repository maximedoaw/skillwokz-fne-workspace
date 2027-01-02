"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FneTransferRequest } from "@/components/espace/fne-transfer-request";
import type { FneAgentAssignedCase } from "@/components/espace/fne-agent-assigned-cases";

type RequestItem = { id: string; candidateName: string; targetName: string; status: "pending" | "approved" | "rejected"; note: string | null };

export function FneDashboardTransfers({ cases, enabled }: { cases: FneAgentAssignedCase[]; enabled: boolean }) {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/fne-agent/transfer-summary", { cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = await response.json() as { requests: RequestItem[] };
        if (active && Array.isArray(data.requests)) { setRequests(data.requests); setError(""); }
      } catch {
        if (active) setError("Impossible d’actualiser les demandes de transfert.");
      } finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    const update = () => void refresh();
    window.addEventListener("fne-transfers-changed", update);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("fne-transfers-changed", update); };
  }, [enabled]);
  const eligible = cases.filter((item) => item.assignmentStatus === "assigned" || item.reviewDecision === "needs_documents");
  const pendingCount = requests.filter((item) => item.status === "pending").length;
  return <section className="space-y-4 rounded-xl border border-[#b8dfc4] bg-white p-4 sm:p-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-lg font-semibold text-[#173b25]">Transferts de dossiers</h2>
        <p className="mt-1 text-sm text-[#526258]">Transmets une demande au chef d’agence et suis sa décision ici.</p></div>
      <Link href="/espace/agent-fne/transfert" className="text-sm font-medium text-[#087a49] underline">Voir la page Transfert</Link>
    </header>
    {enabled && <>
      <p className="rounded-lg bg-[#eaf7ed] px-3 py-2 text-sm text-[#17643d]">{pendingCount} demande(s) en attente de décision</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <h3 className="text-sm font-semibold">Dossiers transférables</h3>
      <div className="divide-y divide-[#e3ebe4]">
        {(expanded ? eligible : eligible.slice(0, 5)).map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div><p className="font-medium">{item.candidateName}</p><p className="text-xs text-[#526258]">{item.targetRole} · {item.city}</p></div>
          <FneTransferRequest assignmentId={item.id} />
        </div>)}
        {!eligible.length && <p className="py-2 text-sm text-[#526258]">Aucun dossier transférable.</p>}
      </div>
      {eligible.length > 5 && <button type="button" className="text-sm text-[#087a49] underline" onClick={() => setExpanded(!expanded)}>
        {expanded ? "Réduire la liste" : "Afficher les " + eligible.length + " dossiers"}
      </button>}
      {!!requests.length && <>
        <h3 className="text-sm font-semibold">Dernières demandes</h3>
        <ul className="divide-y divide-[#e3ebe4]">
          {requests.slice(0, 5).map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
            <div><p className="font-medium">{item.candidateName}</p><p className="text-[#526258]">Vers {item.targetName}</p>
              {item.note && <p className="text-[#526258]">{item.note}</p>}</div>
            <span className="text-[#17643d]">{item.status === "pending" ? "En attente" : item.status === "approved" ? "Validée" : "Refusée"}</span>
          </li>)}
        </ul>
      </>}
    </>}
    {!enabled && <p className="text-sm text-[#526258]">Disponible dans la simulation de développement.</p>}
  </section>;
}
