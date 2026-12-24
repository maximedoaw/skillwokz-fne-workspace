"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { FneAgentAssignedCase } from "@/components/espace/fne-agent-assigned-cases";

type CaseStatusFilter = "all" | "to_review" | "missing_documents" | "approved";

function getCaseStatus(item: FneAgentAssignedCase): Exclude<CaseStatusFilter, "all"> {
  if (item.reviewDecision === "approved") {
    return "approved";
  }
  if (item.reviewDecision === "needs_documents") {
    return "missing_documents";
  }
  return "to_review";
}

function isCaseStatusFilter(value: string): value is CaseStatusFilter {
  return (
    value === "all" ||
    value === "to_review" ||
    value === "missing_documents" ||
    value === "approved"
  );
}

const statusLabels: Record<Exclude<CaseStatusFilter, "all">, string> = {
  to_review: "À valider",
  missing_documents: "Pièces attendues",
  approved: "Validé",
};

export function FneAgentDashboardCaseSearch({
  cases,
  enabled,
}: {
  cases: FneAgentAssignedCase[];
  enabled: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<CaseStatusFilter>("all");
  const normalizedQuery = query.trim().toLocaleLowerCase("fr");
  const filteredCases = cases.filter((item) => {
    const matchesStatus = status === "all" || getCaseStatus(item) === status;
    const searchableText = [
      item.candidateName,
      item.targetRole,
      item.city,
      item.region,
      item.matricule ?? "",
    ]
      .join(" ")
      .toLocaleLowerCase("fr");

    return matchesStatus && searchableText.includes(normalizedQuery);
  });

  return (
    <section
      aria-labelledby="fne-dashboard-case-search-title"
      className="space-y-3 rounded-lg border border-[#d3d8df] bg-white p-4 sm:p-5"
    >
      <div>
        <h2
          id="fne-dashboard-case-search-title"
          className="text-lg font-semibold text-[#26392d]"
        >
          Rechercher un dossier
        </h2>
        <p className="mt-1 text-sm text-[#626b64]">
          Recherchez par nom, métier, ville ou matricule, puis filtrez par
          statut.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <label className="relative block">
          <span className="sr-only">Rechercher un dossier</span>
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#68726b]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Nom, métier, ville ou matricule"
            className="min-h-11 w-full rounded-md border border-[#cbd2cc] bg-white pl-10 pr-3 text-sm outline-none focus-visible:border-[#087a49] focus-visible:ring-2 focus-visible:ring-[#087a49]/20"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-[#526258]">
          Filtrer par statut
          <select
            value={status}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (isCaseStatusFilter(value)) {
                setStatus(value);
              }
            }}
            className="min-h-11 rounded-md border border-[#cbd2cc] bg-white px-3 text-sm text-[#26392d] outline-none focus-visible:border-[#087a49] focus-visible:ring-2 focus-visible:ring-[#087a49]/20"
          >
            <option value="all">Tous les statuts</option>
            <option value="to_review">À valider</option>
            <option value="missing_documents">Pièces attendues</option>
            <option value="approved">Validé</option>
          </select>
        </label>
      </div>
      <p aria-live="polite" className="text-xs text-[#68726b]">
        {filteredCases.length} dossier{filteredCases.length === 1 ? "" : "s"}
      </p>
      {filteredCases.length ? (
        <ul className="divide-y divide-[#e5e7e5]">
          {filteredCases.map((item) => {
            const caseStatus = getCaseStatus(item);
            return (
              <li key={item.id}>
                <Link
                  href={`/espace/agent-fne/dossiers#${item.id}`}
                  className="flex min-h-14 flex-wrap items-center justify-between gap-2 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#26392d]">
                      {item.candidateName}
                    </span>
                    <span className="block truncate text-xs text-[#68726b]">
                      {item.targetRole} · {item.city}, {item.region}
                      {item.matricule ? ` · ${item.matricule}` : ""}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      caseStatus === "approved"
                        ? "bg-[#eaf9ef] text-[#155e35]"
                        : caseStatus === "missing_documents"
                          ? "bg-[#fff4df] text-[#8a4b05]"
                          : "bg-[#edf2ff] text-[#344b91]"
                    }`}
                  >
                    {statusLabels[caseStatus]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-md bg-[#f5f6f4] p-4 text-sm text-[#626b64]">
          {!enabled
            ? "La recherche des dossiers sera disponible lorsque le suivi sera activé."
            : cases.length
              ? "Aucun dossier ne correspond à cette recherche et à ce statut."
              : "Aucun dossier ne vous est actuellement attribué."}
        </p>
      )}
    </section>
  );
}
