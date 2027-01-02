import { desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryAgentTransferRequest as transfers, beneficiaryAgentAssignment as assignments, user } from "@/lib/db/schema";
import { getFneAgencyActor } from "@/lib/fne-agency-transfers";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const actor = await getFneAgencyActor(session.user.id);
  if (!actor || actor.isHead) return Response.json({ error: "Espace agent indisponible." }, { status: 403 });
  const rows = await db.select({
    id: transfers.id, assignmentId: transfers.assignmentId, targetId: transfers.targetId,
    status: transfers.status, note: transfers.reviewNote, candidateId: assignments.candidateUserId,
  }).from(transfers).innerJoin(assignments, eq(transfers.assignmentId, assignments.id))
    .where(eq(transfers.requesterId, actor.userId)).orderBy(desc(transfers.createdAt)).limit(20);
  const ids = [...new Set(rows.flatMap((row) => [row.targetId, row.candidateId]))];
  const names = ids.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids)) : [];
  const name = (id: string) => names.find((item) => item.id === id)?.name || "Nom non renseigné";
  return Response.json({ requests: rows.map((row) => ({
    id: row.id, assignmentId: row.assignmentId, candidateName: name(row.candidateId),
    targetName: name(row.targetId), status: row.status, note: row.note,
  })) }, { headers: { "Cache-Control": "no-store" } });
}
