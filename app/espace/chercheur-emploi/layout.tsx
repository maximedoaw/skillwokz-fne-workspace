import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import {
  WorkspaceHeader,
  WorkspaceStepperCard,
} from "@/components/espace/workspace-navigation";
import { DeferredDocumentUploadProvider } from "@/components/espace/deferred-document-upload-provider";
import { Card, CardContent } from "@/components/ui/card";
import { auth } from "@/lib/auth";
import {
  getBeneficiaryAgentAssignment,
  isFneAssignmentSimulationEnabled,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

export default async function BeneficiaryWorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f5f4f1] text-[#17231b]">
      <Suspense fallback={<WorkspaceFallback />}>
        <AuthenticatedWorkspace>{children}</AuthenticatedWorkspace>
      </Suspense>
    </div>
  );
}

async function AuthenticatedWorkspace({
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
    profile.data.profileType !== "beneficiary" ||
    !isOnboardingComplete(profile.data)
  ) {
    redirect("/onboarding");
  }

  const proposalsUnlocked =
    !isFneAssignmentSimulationEnabled() ||
    (await getBeneficiaryAgentAssignment(session.user.id))
      ?.reviewDecision === "approved";

  return (
    <DeferredDocumentUploadProvider>
      <>
        <WorkspaceHeader
          userName={session.user.name}
          email={session.user.email}
        />
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:px-8">
          <aside className="min-w-0 space-y-4">
            <WorkspaceStepperCard proposalsUnlocked={proposalsUnlocked} />
            <Card className="hidden border border-[#dce2dc] bg-white py-0 shadow-sm ring-0 lg:block">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e3f3e8] text-sm font-semibold text-[#087a49]">
                  {profile.data.firstName?.slice(0, 1).toLocaleUpperCase("fr") ??
                    "B"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#26392d]">
                    {profile.data.firstName} {profile.data.lastName}
                  </p>
                  <p className="text-xs text-[#68736b]">
                    Chercheur·euse d’emploi
                  </p>
                </div>
              </CardContent>
            </Card>
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
        <footer className="border-t border-[#e2e8e3] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 text-xs leading-5 text-[#68726b] sm:px-6 lg:px-8">
            L’accompagnement complète les dispositifs de la FNE. Une
            recommandation automatisée n’est ni une décision d’éligibilité ni
            une décision de rejet.
          </div>
        </footer>
      </>
    </DeferredDocumentUploadProvider>
  );
}

function WorkspaceFallback() {
  return (
    <>
      <header className="h-16 border-b border-[#e2e8e3] bg-white" />
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:px-8">
        <div className="h-20 animate-pulse rounded-lg border border-[#dce2dc] bg-white lg:h-64" />
        <main className="min-h-96 animate-pulse rounded-lg border border-[#dce2dc] bg-white" />
      </div>
    </>
  );
}
