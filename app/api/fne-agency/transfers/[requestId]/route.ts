import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryAgentTransferRequest as transfers } from "@/lib/db/schema";
import { getFneAgencyActor, getTransferOptions } from "@/lib/fne-agency-transfers";
import { FNE_ACTIVE_CASE_LIMIT } from "@/lib/fne-agent-assignment-constants";

type Context = { params: Promise<{ requestId: string }> };
export async function POST(request: Request, { params }: Context) {
  try {
    return await decideTransfer(request, { params });
  } catch (error) {
    console.error("Impossible de traiter la demande de transfert.", error);
    return Response.json(
      { error: "La décision n’a pas pu être confirmée. Actualise la liste avant de réessayer." },
      { status: 500 },
    );
  }
}

async function decideTransfer(request: Request, { params }: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  const head = session && await getFneAgencyActor(session.user.id);
  if (!head?.isHead) return Response.json({ error: "Chef d’agence requis." }, { status: 403 });
  const parsed = z.object({ decision: z.enum(["approved", "rejected"]), note: z.string().trim().max(2000).default("") })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success || (parsed.data.decision === "rejected" && !parsed.data.note)) {
    return Response.json({ error: "Indique un motif en cas de refus." }, { status: 400 });
  }
  const { requestId } = await params;
  const [transfer] = await db.select().from(transfers).where(and(eq(transfers.id, requestId),
    eq(transfers.agencyName, head.organizationName), eq(transfers.status, "pending"))).limit(1);
  if (!transfer) return Response.json({ error: "Demande indisponible." }, { status: 404 });
  if (parsed.data.decision === "rejected") {
    const rows = await db.update(transfers).set({ status: "rejected", reviewerId: head.userId,
      reviewNote: parsed.data.note, reviewedAt: new Date() })
      .where(and(eq(transfers.id, requestId), eq(transfers.status, "pending"))).returning({ id: transfers.id });
    return Response.json({ success: rows.length > 0 }, { status: rows.length ? 200 : 409 });
  }
  const options = await getTransferOptions(transfer.assignmentId, transfer.requesterId);
  if (!options || options.actor.organizationName !== head.organizationName ||
    options.actor.city !== head.city || options.actor.region !== head.region ||
    !options.targets.some((target) => target.id === transfer.targetId)) {
    return Response.json({ error: "Le destinataire ou le dossier n’est plus disponible." }, { status: 409 });
  }
  const rows = await db.execute<{ id: string }>(sql`
    WITH locked AS MATERIALIZED (
      SELECT * FROM beneficiary_agent_transfer_request WHERE id = ${requestId} AND status = 'pending' FOR UPDATE
    ), zone AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtext(${head.region}), hashtext(${head.city})) FROM locked
    ), moved AS (
      UPDATE beneficiary_agent_assignment AS a
      SET agent_user_id = locked.target_id, status = 'assigned', assigned_at = now(), updated_at = now(),
        completed_at = null, decided_at = null, review_decision = null, review_note = null, missing_documents = '[]'::jsonb
      FROM locked, zone
      WHERE a.id = locked.assignment_id AND a.agent_user_id = locked.requester_id
        AND (a.status = 'assigned' OR (a.status = 'completed' AND a.review_decision = 'needs_documents'))
        AND (SELECT count(*) FROM beneficiary_agent_assignment AS active
          WHERE active.agent_user_id = locked.target_id AND active.status = 'assigned') < ${FNE_ACTIVE_CASE_LIMIT}
      RETURNING a.id
    )
    UPDATE beneficiary_agent_transfer_request AS t SET status = 'approved', reviewer_id = ${head.userId},
      review_note = ${parsed.data.note}, reviewed_at = now()
    FROM locked, moved WHERE t.id = locked.id RETURNING t.id
  `, "objects");
  if (!rows.length) return Response.json({ error: "Le dossier ou la capacité a changé. Actualise la liste." }, { status: 409 });
  return Response.json({ success: true });
}

export async function GET(request: Request, { params }: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  const head = session && await getFneAgencyActor(session.user.id);
  if (!head?.isHead) return new Response(null, { status: 403 });
  const [transfer] = await db.select({ name: transfers.attachmentName, content: transfers.attachmentBase64 })
    .from(transfers).where(and(eq(transfers.id, (await params).requestId), eq(transfers.agencyName, head.organizationName))).limit(1);
  if (!transfer?.content || !transfer.name) return new Response(null, { status: 404 });
  return new Response(Buffer.from(transfer.content, "base64"), { headers: {
    "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=\"justificatif.pdf\"", "Cache-Control": "private, no-store",
  } });
}
