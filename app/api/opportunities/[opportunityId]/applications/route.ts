import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  beneficiaryAgentAssignment,
  fneAgentOpportunity,
  fneAgentOpportunityApplication,
  onboardingProfile,
} from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

type ApplicationRouteContext = {
  params: Promise<{ opportunityId: string }>;
};

export async function POST(
  _request: Request,
  { params }: ApplicationRouteContext,
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let profile: {
    data: typeof onboardingProfile.$inferSelect.data;
    completedAt: Date | null;
  } | undefined;
  try {
    [profile] = await db
      .select({
        data: onboardingProfile.data,
        completedAt: onboardingProfile.completedAt,
      })
      .from(onboardingProfile)
      .where(eq(onboardingProfile.userId, session.user.id))
      .limit(1);
  } catch (error) {
    console.error("fne_opportunity_application_profile_check_failed", error);
    return Response.json(
      { error: "Le profil bénéficiaire n’a pas pu être vérifié." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (
    !profile?.completedAt ||
    profile.data.profileType !== "beneficiary" ||
    !isOnboardingComplete(profile.data)
  ) {
    return Response.json(
      { error: "Un profil bénéficiaire complet est requis." },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const { opportunityId } = await params;
  try {
    const [opportunity] = await db
      .select({
        id: fneAgentOpportunity.id,
        type: fneAgentOpportunity.type,
        screening: fneAgentOpportunity.screening,
      })
      .from(fneAgentOpportunity)
      .where(eq(fneAgentOpportunity.id, opportunityId))
      .limit(1);

    if (!opportunity) {
      return Response.json(
        { error: "Cette opportunité n’est plus disponible." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (opportunity.type === "employment") {
      const [assignment] = await db
        .select({
          matricule: beneficiaryAgentAssignment.matricule,
          reviewDecision: beneficiaryAgentAssignment.reviewDecision,
        })
        .from(beneficiaryAgentAssignment)
        .where(
          eq(beneficiaryAgentAssignment.candidateUserId, session.user.id),
        )
        .limit(1);

      if (
        assignment?.reviewDecision !== "approved" ||
        !assignment.matricule?.trim()
      ) {
        return Response.json(
          {
            code: "FNE_MATRICULE_REQUIRED",
            error:
              "La candidature à une offre d’emploi est réservée aux bénéficiaires dont le dossier a été validé et le matricule FNE attribué.",
          },
          { status: 403, headers: { "Cache-Control": "no-store" } },
        );
      }
    }

    const [application] = await db
      .insert(fneAgentOpportunityApplication)
      .values({
        id: crypto.randomUUID(),
        opportunityId,
        candidateUserId: session.user.id,
      })
      .onConflictDoNothing()
      .returning({ id: fneAgentOpportunityApplication.id });

    return Response.json(
      { success: true, alreadyApplied: !application, interviewRequired: opportunity.type === "employment" && !!opportunity.screening && opportunity.screening.enabled !== false },
      {
        status: application ? 201 : 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    console.error("fne_opportunity_application_create_failed", error);
    return Response.json(
      { error: "La candidature n’a pas pu être enregistrée." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
