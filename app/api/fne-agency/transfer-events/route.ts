import { and, desc, eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryAgentTransferRequest as transfers } from "@/lib/db/schema";
import { getFneAgencyActor } from "@/lib/fne-agency-transfers";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const actor = await getFneAgencyActor(session.user.id);
  if (!actor) return Response.json({ events: [] }, { headers: { "Cache-Control": "no-store" } });
  const scope = actor.isHead
    ? eq(transfers.agencyName, actor.organizationName)
    : or(eq(transfers.requesterId, actor.userId), eq(transfers.targetId, actor.userId));
  const rows = await db.select({
    id: transfers.id, status: transfers.status, requesterId: transfers.requesterId,
  }).from(transfers).where(and(scope)).orderBy(desc(transfers.createdAt)).limit(100);
  return Response.json({ events: rows }, { headers: { "Cache-Control": "no-store" } });
}
