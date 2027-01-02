import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getAgentAssignmentOverview, isFneAssignmentSimulationEnabled } from "@/lib/beneficiary-agent-assignment";
import { FneTransferRequest } from "@/components/espace/fne-transfer-request";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { beneficiaryAgentTransferRequest as transfers } from "@/lib/db/schema";

export default function TransferPage() {
  return <Suspense fallback={<p role="status">Chargement des transferts…</p>}><TransferContent /></Suspense>;
}

async function TransferContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const overview = await getAgentAssignmentOverview(session.user.id);
  const cases = overview.assignments;
  const requests = isFneAssignmentSimulationEnabled() ? await db.select({
    assignmentId: transfers.assignmentId, status: transfers.status, note: transfers.reviewNote,
  }).from(transfers).where(and(eq(transfers.requesterId, session.user.id)))
    .orderBy(desc(transfers.createdAt)) : [];
  return <section className="space-y-5">
    <header>
      <p className="text-sm font-semibold text-[#087a49]">Espace agent FNE</p>
      <h1 className="mt-1 text-3xl font-semibold">Transfert de dossier</h1>
      <p className="mt-2 text-sm text-[#526258]">Retrouve les dossiers de ton portefeuille. Pour un dossier transférable, propose un destinataire et adresse un message justificatif au chef d’agence.</p>
    </header>
    {!isFneAssignmentSimulationEnabled() ? <p>Les transferts sont disponibles dans la simulation de développement.</p> :
      cases.length ? <div className="grid gap-3 lg:grid-cols-2">
        {cases.map((item) => <article key={item.id} className="space-y-3 rounded-xl border bg-white p-5">
          <p className="text-xs text-[#526258]">Bénéficiaire</p>
          <h2 className="font-semibold">{item.candidateName}</h2>
          <p className="text-sm text-[#526258]">{item.targetRole} · {item.city}</p>
          <p className="text-sm text-[#526258]">{item.status === "assigned" ? "En cours" :
            item.reviewDecision === "needs_documents" ? "Pièces demandées" : "Dossier validé"}</p>
          {item.status === "assigned" || item.reviewDecision === "needs_documents" ?
            <FneTransferRequest assignmentId={item.id} initialRequest={requests.find((request) => request.assignmentId === item.id) ?? null} /> :
            <p className="text-xs text-[#526258]">Ce dossier est clôturé et ne peut plus être transféré.</p>}
        </article>)}
      </div> : <p className="rounded-xl bg-white p-5">Aucun dossier transférable pour le moment.</p>}
  </section>;
}
