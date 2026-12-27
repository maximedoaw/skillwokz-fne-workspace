import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { DeferredDocumentUploadProvider } from "@/components/espace/deferred-document-upload-provider";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

export default function EntrepreneurLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<EntrepreneurFallback />}>
      <AuthenticatedEntrepreneur>{children}</AuthenticatedEntrepreneur>
    </Suspense>
  );
}

async function AuthenticatedEntrepreneur({
  children,
}: {
  children: ReactNode;
}) {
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

  if (
    !profile?.completedAt ||
    profile.data.profileType !== "entrepreneur" ||
    !isOnboardingComplete(profile.data)
  ) {
    redirect("/onboarding");
  }

  return (
    <DeferredDocumentUploadProvider>
      {children}
    </DeferredDocumentUploadProvider>
  );
}

function EntrepreneurFallback() {
  return (
    <main className="min-h-screen animate-pulse bg-[#f5f4f1]">
      <div className="h-16 border-b border-[#e2e8e3] bg-white" />
    </main>
  );
}
