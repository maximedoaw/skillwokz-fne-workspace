import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { IdentityDocumentSection } from "@/components/espace/identity-document-section";
import { EntrepreneurWorkspace } from "@/components/espace/entrepreneur-workspace";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  beneficiaryIdentityDocument,
  onboardingProfile,
} from "@/lib/db/schema";
import {
  getLocalBiometricStatus,
  IdentifySyncError,
  type LocalBiometricStatus,
} from "@/lib/skillwokz-identify";

export default function EntrepreneurDashboardPage() {
  return (
    <Suspense fallback={<EntrepreneurPageFallback />}>
      <EntrepreneurDashboardContent />
    </Suspense>
  );
}

async function EntrepreneurDashboardContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const [profile] = await db
    .select({ data: onboardingProfile.data })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (!profile || profile.data.profileType !== "entrepreneur") {
    redirect("/onboarding");
  }

  const [identityDocument] = await db
    .select({
      fileName: beneficiaryIdentityDocument.fileName,
      fileSize: beneficiaryIdentityDocument.fileSize,
      uploadedAt: beneficiaryIdentityDocument.uploadedAt,
    })
    .from(beneficiaryIdentityDocument)
    .where(eq(beneficiaryIdentityDocument.userId, session.user.id))
    .limit(1);

  let localBiometricStatus: LocalBiometricStatus | null = null;
  let localBiometricConfigurationUnavailable = false;
  if (
    process.env.NODE_ENV === "development" &&
    process.env.OPEN_SOURCE_BIOMETRIC_PILOT === "true"
  ) {
    try {
      localBiometricStatus = await getLocalBiometricStatus();
    } catch (error) {
      if (!(error instanceof IdentifySyncError)) {
        throw error;
      }
      localBiometricConfigurationUnavailable = true;
      console.error("Could not load local biometric pilot status.", {
        reason: error.reason,
        statusCode: error.statusCode,
      });
    }
  }

  return (
    <EntrepreneurWorkspace
      section="dashboard"
      project={profile.data}
      userName={session.user.name}
      email={session.user.email}
      identityContent={
        <IdentityDocumentSection
          currentDocument={
            identityDocument
              ? {
                  ...identityDocument,
                  uploadedAt: identityDocument.uploadedAt.toISOString(),
                }
              : null
          }
          uploadEnabled={process.env.NODE_ENV === "development"}
          verificationEnabled={localBiometricStatus?.enabled ?? false}
          unavailableReason={
            localBiometricConfigurationUnavailable
              ? "configuration"
              : (localBiometricStatus?.reason ?? "disabled")
          }
        />
      }
    />
  );
}

function EntrepreneurPageFallback() {
  return (
    <main
      aria-busy="true"
      className="min-h-screen animate-pulse bg-[#f5f4f1]"
    >
      <div className="h-16 border-b border-[#e2e8e3] bg-white" />
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="h-96 rounded-lg border border-[#dce2dc] bg-white" />
      </div>
    </main>
  );
}
