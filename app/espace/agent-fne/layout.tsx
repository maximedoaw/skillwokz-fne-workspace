import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { TransferNotificationListener } from "@/components/espace/transfer-notification-listener";

import {
  FneAgentDesktopHeader,
  FneAgentDesktopNavigation,
  FneAgentMobileHeader,
} from "@/components/espace/fne-agent-navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";
import { workspacePaths } from "@/lib/routes";

export const instant = false;

export default async function FneAgentLayout({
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

  if (profile?.data.profileType === "beneficiary") {
    redirect(workspacePaths.beneficiary);
  }
  if (profile?.completedAt && profile.data.profileType === "fne_agent" && profile.data.fneAgencyRole === "head") {
    redirect("/espace/chef-agence");
  }
  if (
    !profile?.completedAt ||
    profile.data.profileType !== "fne_agent" ||
    !isOnboardingComplete(profile.data)
  ) {
    redirect("/onboarding");
  }

  const firstName =
    profile.data.firstName?.trim() ||
    session.user.name.trim().split(/\s+/u)[0] ||
    "Agent";
  const agency =
    [profile.data.organizationName, profile.data.region]
      .filter(Boolean)
      .join(" · ") || "Agence à préciser";
  const fullName =
    [profile.data.firstName, profile.data.lastName].filter(Boolean).join(" ") ||
    session.user.name;

  return (
    <div className="min-h-screen bg-[#f5f4f1] text-[#111111] lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <TransferNotificationListener role="agent" />
      <FneAgentDesktopNavigation
        userName={fullName}
        agency={agency}
      />
      <div className="min-w-0">
        <FneAgentMobileHeader
          userName={fullName}
          agency={agency}
        />
        <main className="mx-auto min-h-[calc(100vh-8rem)] max-w-[1600px] space-y-5 px-4 py-5 pb-8 sm:px-6 sm:py-7 lg:px-8 lg:pb-10">
          <FneAgentDesktopHeader firstName={firstName} agency={agency} />
          <div
            role="status"
            className="rounded-md border border-[#f1d49e] bg-[#fff9ed] px-4 py-3 text-sm leading-5 text-[#77400f]"
          >
            {process.env.NODE_ENV === "development" ? (
              <>
                Simulation de développement uniquement : utilise des comptes
                et des profils fictifs. L’attribution suit la région et la
                ville, avec un maximum de 15 dossiers actifs par agent. Ne
                traite aucune donnée réelle dans ce mode.
              </>
            ) : (
              <>
                Profil agent déclaré, non vérifié. Les dossiers, décisions et
                outils internes resteront indisponibles tant qu’une habilitation
                distincte n’aura pas été accordée par les responsables FNE.
                Contactez les responsables habilités pour cette démarche.
              </>
            )}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
