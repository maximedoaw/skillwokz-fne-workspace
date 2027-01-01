import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getAgentQueuePage } from "@/lib/beneficiary-agent-assignment";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const raw = new URL(request.url).searchParams.get("page") ?? "1";
  const page = Number(raw);
  if (!Number.isSafeInteger(page) || page < 1) return Response.json({ error: "Page invalide." }, { status: 400 });
  const queue = await getAgentQueuePage(session.user.id, page);
  if (!queue) return Response.json({ error: "File d’attente indisponible." }, { status: 403 });
  return Response.json(queue, { headers: { "Cache-Control": "no-store" } });
}
