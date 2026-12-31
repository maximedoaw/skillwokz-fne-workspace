"use client";

import { useEffect, useState } from "react";
import { BriefcaseBusiness, GraduationCap, Mail, MapPin } from "lucide-react";
import type { InterviewReport } from "@/lib/opportunity-interview-report";
import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type OpportunityType = "employment" | "training";

type OpportunityApplication = {
  id: string;
  appliedAt: string;
  interview: { status: string; messages: { role: string; content: string }[]; report: InterviewReport | null } | null;
  videoAttempts: { id: string; number: number; status: string }[];
  opportunity: {
    id: string;
    type: OpportunityType;
    title: string;
    organizationName: string;
    city: string;
    region: string;
  };
  candidate: {
    name: string;
    email: string;
    city: string;
    targetRole: string;
  };
};

type ApplicationsResponse = {
  applications: OpportunityApplication[];
};

export function FneAgentOpportunityApplications() {
  const [applications, setApplications] = useState<OpportunityApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const response = await fetch(
          "/api/fne-agent/opportunities/applications",
          { cache: "no-store" },
        );
        const payload = (await response.json()) as
          | ApplicationsResponse
          | { error?: string };
        if (!response.ok) {
          throw new Error(
            "error" in payload && typeof payload.error === "string"
              ? payload.error
              : "Les candidatures n’ont pas pu être chargées.",
          );
        }
        if (active && "applications" in payload) {
          setApplications(payload.applications);
        }
      } catch (caughtError) {
        if (active) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Les candidatures n’ont pas pu être chargées.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadApplications();
    return () => {
      active = false;
    };
  }, []);

  const groups = Array.from(
    applications.reduce((grouped, application) => {
      const current = grouped.get(application.opportunity.id);
      if (current) {
        current.applications.push(application);
      } else {
        grouped.set(application.opportunity.id, {
          opportunity: application.opportunity,
          applications: [application],
        });
      }
      return grouped;
    }, new Map<string, { opportunity: OpportunityApplication["opportunity"]; applications: OpportunityApplication[] }>()),
    ([id, group]) => ({ id, ...group }),
  );

  if (isLoading) {
    return (
      <p role="status" className="text-sm text-[#657168]">
        Chargement des candidatures et inscriptions…
      </p>
    );
  }

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        {error}
      </p>
    );
  }

  if (groups.length === 0) {
    return (
      <Card className="border border-[#dce2dc] bg-white shadow-sm ring-0">
        <CardContent className="p-5 text-sm leading-6 text-[#657168]">
          Aucune candidature ou inscription n’a encore été reçue. Elles
          apparaîtront ici, regroupées par publication.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map(({ id, opportunity, applications: candidates }) => (
        <Card
          key={id}
          className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0"
        >
          <CardHeader className="gap-2 border-b border-[#e5e7e5] px-4 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-0 bg-[#eaf9ef] text-[#17643a]">
                {opportunity.type === "employment" ? (
                  <BriefcaseBusiness aria-hidden="true" />
                ) : (
                  <GraduationCap aria-hidden="true" />
                )}
                {opportunity.type === "employment" ? "Emploi" : "Formation"}
              </Badge>
              <span className="text-xs text-[#727c74]">
                {candidates.length}{" "}
                {opportunity.type === "employment" ? "candidature" : "inscription"}
                {candidates.length > 1 ? "s" : ""}
              </span>
            </div>
            <CardTitle className="text-base text-[#26392d]">
              {opportunity.title}
            </CardTitle>
            <CardDescription className="text-sm text-[#657168]">
              {opportunity.organizationName} · {opportunity.city},{" "}
              {opportunity.region}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="space-y-3 p-4">
              {candidates.filter((candidate) => candidate.interview || candidate.videoAttempts.length).map((candidate) => (
                <details key={candidate.id} className="rounded-md border p-3">
                  <summary className="cursor-pointer font-semibold">Entretien de {candidate.candidate.name}</summary>
                  <p className="my-2 text-sm">{candidate.interview?.status === "completed" ? "Terminé" : "En cours"}</p>
                  {candidate.videoAttempts.map((attempt) => (
                    <p key={attempt.id} className="my-2 text-sm">Tentative {attempt.number} · {attempt.status === "saved" ? "Transcription enregistrée" : "Commencée"}</p>
                  ))}
                  <InterviewAnalysis applicationId={candidate.id} initialReport={candidate.interview?.report ?? null} completed={candidate.interview?.status === "completed"} />
                  {candidate.interview?.messages.map((message, index) => (
                    <p key={index} className="my-2 text-sm"><strong>{message.role === "assistant" ? "Suzanne" : "Candidat"} · </strong>{message.content}</p>
                  ))}
                </details>
              ))}
            </div>
            <div className="hidden overflow-hidden rounded-b-lg sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f7f8f5] hover:bg-[#f7f8f5]">
                    <TableHead className="pl-5">Candidat</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Métier recherché</TableHead>
                    <TableHead>Ville</TableHead>
                    <TableHead className="pr-5">Reçue le</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map(
                    ({ id: applicationId, appliedAt, candidate }) => (
                      <TableRow key={applicationId}>
                        <TableCell className="pl-5 font-medium text-[#26392d]">
                          {candidate.name}
                        </TableCell>
                        <TableCell>
                          <a
                            href={`mailto:${candidate.email}`}
                            className="inline-flex max-w-56 items-center gap-1.5 break-all text-[#087a49] underline underline-offset-2"
                          >
                            <Mail
                              size={14}
                              className="shrink-0"
                              aria-hidden="true"
                            />
                            {candidate.email}
                          </a>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {candidate.targetRole}
                        </TableCell>
                        <TableCell>
                          {candidate.city || "Non renseignée"}
                        </TableCell>
                        <TableCell className="pr-5 text-[#657168]">
                          <time dateTime={appliedAt}>
                            {formatDate(appliedAt)}
                          </time>
                        </TableCell>
                      </TableRow>
                    ),
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="grid gap-3 p-4 sm:hidden">
              {candidates.map(
                ({ id: applicationId, appliedAt, candidate }) => (
                  <article
                    key={applicationId}
                    className="min-w-0 rounded-md border border-[#e5e7e5] bg-[#fcfcfa] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-semibold text-[#26392d]">
                        {candidate.name}
                      </p>
                      <time
                        dateTime={appliedAt}
                        className="text-xs text-[#727c74]"
                      >
                        {formatDate(appliedAt)}
                      </time>
                    </div>
                    <a
                      href={`mailto:${candidate.email}`}
                      className="mt-2 inline-flex min-h-8 max-w-full items-center gap-1.5 break-all text-sm text-[#087a49] underline underline-offset-2"
                    >
                      <Mail
                        size={14}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                      {candidate.email}
                    </a>
                    <p className="mt-2 text-sm text-[#526258]">
                      Métier recherché : {candidate.targetRole}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#526258]">
                      <MapPin
                        size={14}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                      {candidate.city || "Ville non renseignée"}
                    </p>
                  </article>
                ),
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function InterviewAnalysis({ applicationId, initialReport, completed, onReport }: {
  applicationId: string; initialReport: InterviewReport | null; completed: boolean;
  onReport?: (report: InterviewReport) => void;
}) {
  const [report, setReport] = useState(initialReport);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function analyze() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/fne-agent/opportunities/applications", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ applicationId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Analyse indisponible.");
      setReport(result.report as InterviewReport);
      onReport?.(result.report as InterviewReport);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Analyse indisponible.");
    } finally { setBusy(false); }
  }
  if (!completed) return null;
  return (
    <section className="my-3 space-y-3 rounded-md bg-[#f4faf5] p-3">
      <h3 className="font-semibold">Rapport de présélection</h3>
      {report ? <>
        <p className="text-sm">{report.summary}</p>
        {report.competencies.map((item) => (
          <div key={item.skill} className="space-y-1 text-sm">
            <p className="font-semibold">{item.skill} · {item.assessment === "documented" ? "Déclarée avec éléments" : item.assessment === "to_clarify" ? "À clarifier" : "Non abordée"}</p>
            <p>{item.notes}</p>
            {item.evidence.map((quote, i) => <blockquote key={i} className="border-l-2 pl-2">« {quote} »</blockquote>)}
          </div>
        ))}
        {report.questionsToVerify.length ? <div className="text-sm"><p className="font-semibold">Questions à vérifier</p><ul className="list-disc pl-5">{report.questionsToVerify.map((question, i) => <li key={i}>{question}</li>)}</ul></div> : null}
        <p className="text-xs text-[#526258]">Analyse des déclarations du candidat. La décision appartient au conseiller.</p>
      </> : <>
        <p className="text-sm">Le rapport n’est pas encore disponible.</p>
        <Button disabled={busy} onClick={() => void analyze()}>{busy ? "Analyse…" : "Générer le rapport"}</Button>
      </>}
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </section>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
