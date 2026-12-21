import { inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import {
  FneAgentAssignedCases,
  type FneAgentAssignedCase,
} from "@/components/espace/fne-agent-assigned-cases";
import {
  FneAgentWorkspace,
  type FneAgentSection,
} from "@/components/espace/fne-agent-workspace";
import { auth } from "@/lib/auth";
import {
  getAgentAssignmentOverview,
  isFneAssignmentSimulationEnabled,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";

type FneAgentSubsection = Exclude<FneAgentSection, "dashboard">;

const sections = [
  "validation",
  "dossiers",
  "offres",
  "impact",
] as const satisfies readonly FneAgentSubsection[];

function isFneAgentSubsection(
  section: string,
): section is FneAgentSubsection {
  return sections.some((candidate) => candidate === section);
}

export default async function FneAgentSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isFneAgentSubsection(section)) {
    notFound();
  }

  if (section === "dossiers") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }

    const overview = await getAgentAssignmentOverview(session.user.id);
    const candidateIds = overview.assignments.map(
      (assignment) => assignment.candidateUserId,
    );
    const candidateProfiles = candidateIds.length
      ? await db
          .select({
            userId: onboardingProfile.userId,
            data: onboardingProfile.data,
          })
          .from(onboardingProfile)
          .where(inArray(onboardingProfile.userId, candidateIds))
      : [];
    const profilesByUserId = new Map(
      candidateProfiles.map((profile) => [profile.userId, profile.data]),
    );

    const cases: FneAgentAssignedCase[] = overview.assignments.map(
      (assignment) => {
        const profile = profilesByUserId.get(assignment.candidateUserId);
        const name = [profile?.firstName, profile?.lastName]
          .filter(Boolean)
          .join(" ");

        return {
          id: assignment.id,
          candidateName: name || "Chercheur·euse de test",
          targetRole:
            profile?.targetRole === "Autre"
              ? profile.customTargetRole || "Métier à préciser"
              : profile?.targetRole || "Métier à préciser",
          city: assignment.city,
          region: assignment.region,
          queuedAt: assignment.queuedAt.toISOString(),
        };
      },
    );

    return (
      <FneAgentAssignedCases
        enabled={isFneAssignmentSimulationEnabled()}
        cases={cases}
        activeCount={overview.activeCount}
        queuedCount={overview.queuedCount}
      />
    );
  }

  return <FneAgentWorkspace section={section} />;
}
