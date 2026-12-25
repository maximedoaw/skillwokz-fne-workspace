import { desc, eq } from "drizzle-orm";
import { connection } from "next/server";

import { authorizeFneOpportunityAgent } from "@/lib/fne-agent-opportunities";
import { db } from "@/lib/db";
import {
  fneAgentOpportunity,
  fneAgentOpportunityApplication,
  onboardingProfile,
  user,
} from "@/lib/db/schema";

export async function GET() {
  await connection();
  const access = await authorizeFneOpportunityAgent();
  if (access instanceof Response) {
    return access;
  }

  try {
    const applications = await db
      .select({
        id: fneAgentOpportunityApplication.id,
        appliedAt: fneAgentOpportunityApplication.createdAt,
        opportunityId: fneAgentOpportunity.id,
        opportunityType: fneAgentOpportunity.type,
        opportunityTitle: fneAgentOpportunity.title,
        organizationName: fneAgentOpportunity.organizationName,
        opportunityCity: fneAgentOpportunity.city,
        opportunityRegion: fneAgentOpportunity.region,
        candidateName: user.name,
        candidateEmail: user.email,
        profile: onboardingProfile.data,
      })
      .from(fneAgentOpportunityApplication)
      .innerJoin(
        fneAgentOpportunity,
        eq(
          fneAgentOpportunityApplication.opportunityId,
          fneAgentOpportunity.id,
        ),
      )
      .innerJoin(
        user,
        eq(fneAgentOpportunityApplication.candidateUserId, user.id),
      )
      .innerJoin(
        onboardingProfile,
        eq(fneAgentOpportunityApplication.candidateUserId, onboardingProfile.userId),
      )
      .where(eq(fneAgentOpportunity.agentUserId, access.userId))
      .orderBy(desc(fneAgentOpportunityApplication.createdAt));

    return Response.json(
      {
        applications: applications.map((application) => {
          const firstName =
            typeof application.profile.firstName === "string"
              ? application.profile.firstName.trim()
              : "";
          const lastName =
            typeof application.profile.lastName === "string"
              ? application.profile.lastName.trim()
              : "";
          const targetRole =
            application.profile.targetRole === "Autre" &&
            typeof application.profile.customTargetRole === "string"
              ? application.profile.customTargetRole
              : application.profile.targetRole;

          return {
            id: application.id,
            appliedAt: application.appliedAt.toISOString(),
            opportunity: {
              id: application.opportunityId,
              type: application.opportunityType,
              title: application.opportunityTitle,
              organizationName: application.organizationName,
              city: application.opportunityCity,
              region: application.opportunityRegion,
            },
            candidate: {
              name:
                [firstName, lastName].filter(Boolean).join(" ") ||
                application.candidateName,
              email: application.candidateEmail,
              city:
                typeof application.profile.city === "string"
                  ? application.profile.city
                  : "",
              targetRole:
                typeof targetRole === "string" && targetRole.trim()
                  ? targetRole
                  : "Non renseigné",
            },
          };
        }),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("fne_agent_opportunity_applications_list_failed", error);
    return Response.json(
      { error: "Les candidatures n’ont pas pu être chargées." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
