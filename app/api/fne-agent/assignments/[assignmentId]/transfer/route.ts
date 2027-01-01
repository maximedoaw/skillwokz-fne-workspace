import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryAgentTransferRequest as transfers } from "@/lib/db/schema";
import { getTransferOptions } from "@/lib/fne-agency-transfers";

type Context = { params: Promise<{ assignmentId: string }> };
const requestSchema = z.object({
  targetId: z.string().min(1), justification: z.string().trim().min(10).max(3000),
  attachmentName: z.string().max(160).optional(),
  attachmentBase64: z.string().max(2_800_000).regex(/^[A-Za-z0-9+/]*={0,2}$/).optional(),
});

export async function GET(_request: Request, { params }: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const { assignmentId } = await params;
  const options = await getTransferOptions(assignmentId, session.user.id);
  if (!options) return Response.json({ error: "Dossier indisponible." }, { status: 404 });
  const [latest] = await db.select({ status: transfers.status, note: transfers.reviewNote }).from(transfers)
    .where(and(eq(transfers.assignmentId, assignmentId), eq(transfers.requesterId, session.user.id)))
    .orderBy(desc(transfers.createdAt)).limit(1);
  return Response.json({ targets: options.targets, latest: latest ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: Context) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Boolean(parsed.data.attachmentName) !== Boolean(parsed.data.attachmentBase64)) {
    return Response.json({ error: "Renseigne le destinataire et une justification de 10 caractères minimum. Pièce PDF facultative, 2 Mo maximum." }, { status: 400 });
  }
  if (parsed.data.attachmentBase64) {
    const bytes = Buffer.from(parsed.data.attachmentBase64, "base64");
    if (bytes.length > 2_000_000 || bytes.subarray(0, 5).toString() !== "%PDF-") {
      return Response.json({ error: "La pièce jointe doit être un PDF de 2 Mo maximum." }, { status: 400 });
    }
  }
  const { assignmentId } = await params;
  const options = await getTransferOptions(assignmentId, session.user.id);
  if (!options || !options.targets.some((target) => target.id === parsed.data.targetId)) {
    return Response.json({ error: "Ce destinataire n’est plus disponible pour ce dossier." }, { status: 409 });
  }
  const [pending] = await db.select({ id: transfers.id }).from(transfers)
    .where(and(eq(transfers.assignmentId, assignmentId), eq(transfers.status, "pending"))).limit(1);
  if (pending) return Response.json({ error: "Une demande est déjà en attente pour ce dossier." }, { status: 409 });
  const [created] = await db.insert(transfers).values({
    id: crypto.randomUUID(), assignmentId, requesterId: session.user.id, targetId: parsed.data.targetId,
    agencyName: options.actor.organizationName, justification: parsed.data.justification,
    attachmentName: parsed.data.attachmentName, attachmentBase64: parsed.data.attachmentBase64,
  }).onConflictDoNothing().returning({ id: transfers.id });
  if (!created) return Response.json({ error: "Une demande est déjà en attente." }, { status: 409 });
  return Response.json({ success: true }, { status: 201 });
}
