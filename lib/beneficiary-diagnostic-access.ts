import "server-only";

import { eq } from "drizzle-orm";

import { getBeneficiaryCandidateId } from "@/lib/identify-verification-access";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import type { OnboardingDraft } from "@/lib/onboarding";

export async function getBeneficiaryDiagnosticProfile(): Promise<
  { userId: string; profile: OnboardingDraft } | Response
> {
  const userId = await getBeneficiaryCandidateId();
  if (userId instanceof Response) {
    return userId;
  }

  const [profile] = await db
    .select({ data: onboardingProfile.data })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, userId))
    .limit(1);

  if (!profile || profile.data.profileType !== "beneficiary") {
    return Response.json(
      { error: "Un profil chercheur·euse d’emploi complet est requis." },
      { status: 403 },
    );
  }

  return { userId, profile: profile.data };
}
