import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

export const metadata: Metadata = {
  title: "Créer ton espace — FNE",
  description: "Prépare ton espace FNE en fonction de ton profil et de ton rôle.",
};

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingLoading />}>
      <OnboardingContent />
    </Suspense>
  );
}

async function OnboardingContent() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/connexion");
  }

  const [profile] = await db
    .select({
      data: onboardingProfile.data,
      completedAt: onboardingProfile.completedAt,
    })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  return (
    <OnboardingWizard
      initialData={profile?.data ?? {}}
      initialCompleted={
        Boolean(
          profile?.completedAt &&
            profile &&
            isOnboardingComplete(profile.data),
        )
      }
      userName={session.user.name}
    />
  );
}

function OnboardingLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f4f1] px-5">
      <p className="text-sm text-[#5b625e]" role="status">
        Préparation de ton espace…
      </p>
    </main>
  );
}
