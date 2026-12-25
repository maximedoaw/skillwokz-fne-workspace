import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountSettings } from "@/components/espace/account-settings";
import {
  FneAgentAssignedCases,
  type FneAgentAssignedCase,
} from "@/components/espace/fne-agent-assigned-cases";
import {
  FneAgentWorkspace,
  type FneAgentSection,
} from "@/components/espace/fne-agent-workspace";
import { Card, CardContent } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import {
  getAgentAssignmentOverview,
  isFneAssignmentSimulationEnabled,
} from "@/lib/beneficiary-agent-assignment";

type FneAgentSubsection =
  | Exclude<FneAgentSection, "dashboard">
  | "vivier-talents"
  | "parametres";

const sections = [
  "validation",
  "dossiers",
  "vivier-talents",
  "offres",
  "impact",
  "parametres",
] as const satisfies readonly FneAgentSubsection[];

function isFneAgentSubsection(
  section: string,
): section is FneAgentSubsection {
  return sections.some((candidate) => candidate === section);
}

export default function FneAgentSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<FneAgentSectionLoading />}>
      <FneAgentSectionContent params={params} />
    </Suspense>
  );
}

async function FneAgentSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isFneAgentSubsection(section)) {
    notFound();
  }

  if (section === "parametres") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }
    return (
      <AccountSettings
        role="fne_agent"
        userName={session.user.name}
        email={session.user.email}
        matricule={null}
      />
    );
  }

  if (section === "dossiers" || section === "validation") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }

    const overview = await getAgentAssignmentOverview(session.user.id);
    const cases: FneAgentAssignedCase[] = overview.assignments.map(
      (assignment) => ({
        id: assignment.id,
        candidateName: assignment.candidateName,
        targetRole: assignment.targetRole,
        city: assignment.city,
        region: assignment.region,
        assignmentStatus: assignment.status,
        assignedAt:
          assignment.assignedAt?.toISOString() ??
          assignment.queuedAt.toISOString(),
        decidedAt: assignment.decidedAt?.toISOString() ?? null,
        reviewDecision: assignment.reviewDecision,
        reviewNote: assignment.reviewNote,
        missingDocuments: assignment.missingDocuments,
        matricule: assignment.matricule,
        diagnosticSummary: assignment.diagnosticSummary,
        beneficiaryProfile: assignment.beneficiaryProfile,
      }),
    );

    return (
      <FneAgentAssignedCases
        enabled={isFneAssignmentSimulationEnabled()}
        cases={cases}
        activeCount={overview.activeCount}
        queuedCount={overview.queuedCount}
        view={section}
      />
    );
  }

  return (
    <FneAgentWorkspace
      section={section === "vivier-talents" ? "talents" : section}
    />
  );
}

function FneAgentSectionLoading() {
  return (
    <Card className="border border-[#d3d8df] bg-white shadow-none">
      <CardContent
        role="status"
        className="p-6 text-sm text-[#626b64]"
      >
        Chargement de l’espace agent…
      </CardContent>
    </Card>
  );
}
