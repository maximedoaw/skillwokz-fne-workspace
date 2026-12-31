import { eq, desc } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { fneAgentOpportunity, fneAgentOpportunityApplication } from "@/lib/db/schema";

export async function CandidateInterviewList() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const applications = await db.select({
    opportunityId: fneAgentOpportunity.id,
    title: fneAgentOpportunity.title,
    screening: fneAgentOpportunity.screening,
    interview: fneAgentOpportunityApplication.screeningInterview,
  }).from(fneAgentOpportunityApplication)
    .innerJoin(fneAgentOpportunity, eq(fneAgentOpportunityApplication.opportunityId, fneAgentOpportunity.id))
    .where(eq(fneAgentOpportunityApplication.candidateUserId, session.user.id))
    .orderBy(desc(fneAgentOpportunityApplication.createdAt));
  const interviews = applications.filter((item) => item.screening && item.screening.enabled !== false);
  if (!interviews.length) return null;
  return (
    <section className="space-y-3 rounded-lg border bg-white p-4">
      <h2 className="text-lg font-semibold">Entretiens avec Suzanne</h2>
      {interviews.map((item) => (
        <div key={item.opportunityId} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <div><p className="font-medium">{item.title}</p><p className="text-sm text-[#526258]">
            {item.interview?.status === "completed" ? "Terminé" : item.interview ? "En cours" : "À commencer"}
          </p></div>
          <Link className="text-sm font-semibold text-[#087a49] underline" href={`/espace/chercheur-emploi/entretiens/${encodeURIComponent(item.opportunityId)}`}>
            {item.interview?.status === "completed" ? "Consulter" : item.interview ? "Reprendre" : "Commencer"}
          </Link>
        </div>
      ))}
    </section>
  );
}
