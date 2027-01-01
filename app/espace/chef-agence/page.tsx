import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getFneAgencyActor } from "@/lib/fne-agency-transfers";
import { FneAgencyDashboard } from "@/components/espace/fne-agency-dashboard";

export default async function AgencyHeadPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const actor = await getFneAgencyActor(session.user.id);
  if (!actor) return <main className="p-6"><p>L’espace chef d’agence est disponible dans la simulation de développement avec un profil FNE complet.</p></main>;
  if (!actor.isHead) redirect("/espace/agent-fne");
  return <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-8"><FneAgencyDashboard /></main>;
}
