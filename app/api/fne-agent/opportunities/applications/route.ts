import { and, desc, eq, inArray } from "drizzle-orm";
import { connection } from "next/server";

import { authorizeFneOpportunityAgent } from "@/lib/fne-agent-opportunities";
import { opportunityScreeningSchema } from "@/lib/opportunity-screening";
import { generateOpportunityInterviewReport } from "@/lib/skillwokz-diagnostic";
import { db } from "@/lib/db";
import {
  fneAgentOpportunity,
  fneAgentOpportunityApplication,
  onboardingProfile,
  opportunityVideoAttempt,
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
        screening: fneAgentOpportunity.screening,
        candidateName: user.name,
        candidateEmail: user.email,
        profile: onboardingProfile.data,
        interview: fneAgentOpportunityApplication.screeningInterview,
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
    const attempts = applications.length ? await db.select({
      id: opportunityVideoAttempt.id, applicationId: opportunityVideoAttempt.applicationId,
      number: opportunityVideoAttempt.attemptNumber, status: opportunityVideoAttempt.status,
    }).from(opportunityVideoAttempt).where(inArray(opportunityVideoAttempt.applicationId, applications.map((item) => item.id))) : [];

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
            interview: application.interview ? { status: application.interview.status, messages: application.interview.messages, report: application.interview.report ?? null } : null,
            videoAttempts: attempts.filter((attempt) => attempt.applicationId === application.id),
            opportunity: {
              id: application.opportunityId,
              type: application.opportunityType,
              title: application.opportunityTitle,
              organizationName: application.organizationName,
              city: application.opportunityCity,
              region: application.opportunityRegion,
              screening: application.screening ? {
                enabled: application.screening.enabled !== false,
                mode: application.screening.mode ?? "chat",
                criteria: application.screening.criteria,
              } : null,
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

export async function POST(request: Request) {
  const access = await authorizeFneOpportunityAgent();
  if (access instanceof Response) return access;
  const body = await request.json().catch(() => null) as { applicationId?: unknown } | null;
  if (typeof body?.applicationId !== "string") return Response.json({ error: "Candidature invalide." }, { status: 400 });
  const [record] = await db.select({
    interview: fneAgentOpportunityApplication.screeningInterview,
    title: fneAgentOpportunity.title, screening: fneAgentOpportunity.screening,
  }).from(fneAgentOpportunityApplication)
    .innerJoin(fneAgentOpportunity, eq(fneAgentOpportunityApplication.opportunityId, fneAgentOpportunity.id))
    .where(and(eq(fneAgentOpportunityApplication.id, body.applicationId), eq(fneAgentOpportunity.agentUserId, access.userId))).limit(1);
  const screening = opportunityScreeningSchema.safeParse(record?.screening);
  if (!record?.interview || record.interview.status !== "completed" || !screening.success) {
    return Response.json({ error: "Entretien terminé requis." }, { status: 409 });
  }
  try {
    const report = await generateOpportunityInterviewReport({
      title: record.title, screening: screening.data, messages: record.interview.messages,
    });
    await db.update(fneAgentOpportunityApplication).set({ screeningInterview: { ...record.interview, report } })
      .where(eq(fneAgentOpportunityApplication.id, body.applicationId));
    return Response.json({ report });
  } catch {
    return Response.json({ error: "L’analyse est indisponible. Réessaie plus tard." }, { status: 503 });
  }
}
