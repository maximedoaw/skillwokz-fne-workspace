import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

export async function getBeneficiaryCandidateId(): Promise<string | Response> {
  return getCandidateId(false);
}

export async function getIdentityVerificationCandidateId(): Promise<
  string | Response
> {
  return getCandidateId(true);
}

export async function getDiagnosticCandidateId(): Promise<string | Response> {
  return getCandidateId(true);
}

async function getCandidateId(allowEntrepreneurs: boolean): Promise<string | Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  const [profile] = await db
    .select({
      data: onboardingProfile.data,
      completedAt: onboardingProfile.completedAt,
    })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (
    !profile?.completedAt ||
    (profile.data.profileType !== "beneficiary" &&
      (!allowEntrepreneurs || profile.data.profileType !== "entrepreneur")) ||
    !isOnboardingComplete(profile.data)
  ) {
    return Response.json(
      {
        error: allowEntrepreneurs
          ? "Un profil bénéficiaire ou porteur de projet complet est requis."
          : "Un profil chercheur·euse d’emploi complet est requis.",
      },
      { status: 403 },
    );
  }

  return session.user.id;
}
