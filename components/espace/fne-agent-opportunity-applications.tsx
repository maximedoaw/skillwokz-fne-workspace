"use client";

import { useEffect, useState } from "react";
import { BriefcaseBusiness, GraduationCap, Mail, MapPin } from "lucide-react";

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

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
