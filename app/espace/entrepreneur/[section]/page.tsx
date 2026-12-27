import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountSettings } from "@/components/espace/account-settings";
import { BeneficiaryDiagnostic } from "@/components/espace/beneficiary-diagnostic";
import { EntrepreneurWorkspace } from "@/components/espace/entrepreneur-workspace";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";

const sections = ["diagnostic", "revue", "accompagnement", "suivi", "parametres"] as const;

export default function EntrepreneurSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<EntrepreneurSectionFallback />}>
      <EntrepreneurSectionContent params={params} />
    </Suspense>
  );
}

async function EntrepreneurSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!sections.includes(section as (typeof sections)[number])) {
    notFound();
  }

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

  if (section === "diagnostic") {
    return (
      <EntrepreneurWorkspace
        section="diagnostic"
        project={profile.data}
        userName={session.user.name}
        email={session.user.email}
        diagnosticContent={<BeneficiaryDiagnostic hasUploadedCv={false} isEntrepreneur />}
      />
    );
  }

  if (section === "parametres") {
    return (
      <EntrepreneurWorkspace
        section="parametres"
        project={profile.data}
        userName={session.user.name}
        email={session.user.email}
        settingsContent={
          <AccountSettings
            role="entrepreneur"
            userName={session.user.name}
            email={session.user.email}
            matricule={null}
          />
        }
      />
    );
  }

  return (
    <EntrepreneurWorkspace
      section={section as Exclude<(typeof sections)[number], "parametres">}
      project={profile.data}
      userName={session.user.name}
      email={session.user.email}
    />
  );
}

function EntrepreneurSectionFallback() {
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
