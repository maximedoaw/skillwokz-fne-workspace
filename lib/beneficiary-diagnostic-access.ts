import "server-only";

import { eq } from "drizzle-orm";

import { getDiagnosticCandidateId } from "@/lib/identify-verification-access";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import type { OnboardingDraft } from "@/lib/onboarding";

export async function getBeneficiaryDiagnosticProfile(): Promise<
  { userId: string; profile: OnboardingDraft } | Response
> {
  const userId = await getDiagnosticCandidateId();
  if (userId instanceof Response) {
    return userId;
  }

  const [profile] = await db
    .select({ data: onboardingProfile.data })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, userId))
    .limit(1);

  if (
    !profile ||
    (profile.data.profileType !== "beneficiary" &&
      profile.data.profileType !== "entrepreneur")
  ) {
    return Response.json(
      {
        error:
          "Un profil chercheur·euse d’emploi ou porteur·euse de projet complet est requis.",
      },
      { status: 403 },
    );
  }

  return { userId, profile: profile.data };
}
