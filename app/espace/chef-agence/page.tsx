import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { getFneAgencyActor } from "@/lib/fne-agency-transfers";
import { FneAgencyDashboard } from "@/components/espace/fne-agency-dashboard";
import { TransferNotificationListener } from "@/components/espace/transfer-notification-listener";

export default async function AgencyHeadPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl p-6"><p role="status">Chargement de l’espace chef d’agence…</p></main>}>
      <AgencyHeadContent />
    </Suspense>
  );
}

async function AgencyHeadContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const actor = await getFneAgencyActor(session.user.id);
  if (!actor) return <main className="p-6"><p>L’espace chef d’agence est disponible dans la simulation de développement avec un profil FNE complet.</p></main>;
  if (!actor.isHead) redirect("/espace/agent-fne");
  return <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8"><TransferNotificationListener role="head" /><FneAgencyDashboard /></main>;
}
