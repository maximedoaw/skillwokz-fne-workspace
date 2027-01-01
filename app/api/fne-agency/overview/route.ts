import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryAgentAssignment as assignments, beneficiaryAgentTransferRequest as transfers, onboardingProfile } from "@/lib/db/schema";
import { getFneAgencyActor } from "@/lib/fne-agency-transfers";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const head = session && await getFneAgencyActor(session.user.id);
  if (!head?.isHead) return Response.json({ error: "Chef d’agence requis." }, { status: 403 });
  const requested = Number(new URL(request.url).searchParams.get("page") ?? 1);
  if (!Number.isSafeInteger(requested) || requested < 1) return Response.json({ error: "Page invalide." }, { status: 400 });
  const agents = await db.select({ id: onboardingProfile.userId, data: onboardingProfile.data }).from(onboardingProfile)
    .where(and(sql`${onboardingProfile.data}->>'profileType' = 'fne_agent'`,
      sql`${onboardingProfile.data}->>'organizationName' = ${head.organizationName}`,
      sql`${onboardingProfile.data}->>'city' = ${head.city}`, sql`${onboardingProfile.data}->>'region' = ${head.region}`));
  const ids = agents.filter((agent) => agent.data.fneAgencyRole !== "head").map((agent) => agent.id);
  const agencyCases = and(inArray(assignments.agentUserId, ids), eq(assignments.city, head.city), eq(assignments.region, head.region));
  const [counts] = ids.length ? await db.select({
    total: count(),
    completed: sql<number>`count(*) filter (where ${assignments.status} = 'completed')`.mapWith(Number),
    active: sql<number>`count(*) filter (where ${assignments.status} = 'assigned')`.mapWith(Number),
  }).from(assignments).where(agencyCases) : [];
  const total = counts?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 10));
  const page = Math.min(requested, pageCount);
  const cases = ids.length ? await db.select({
    id: assignments.id, candidateId: assignments.candidateUserId, agentId: assignments.agentUserId,
    status: assignments.status, decision: assignments.reviewDecision, decidedAt: assignments.decidedAt,
  }).from(assignments).where(agencyCases)
    .orderBy(desc(assignments.updatedAt), desc(assignments.id)).limit(10).offset((page - 1) * 10) : [];
  const requests = await db.select({
    id: transfers.id, assignmentId: transfers.assignmentId, requesterId: transfers.requesterId,
    targetId: transfers.targetId, justification: transfers.justification, attachmentName: transfers.attachmentName,
    status: transfers.status, reviewNote: transfers.reviewNote, createdAt: transfers.createdAt,
  }).from(transfers).where(eq(transfers.agencyName, head.organizationName))
    .orderBy(desc(transfers.createdAt)).limit(100);
  const transferAssignments = requests.length ? await db.select({ id: assignments.id, candidateId: assignments.candidateUserId })
    .from(assignments).where(inArray(assignments.id, requests.map((item) => item.assignmentId))) : [];
  const candidateIds = [...new Set([...cases.map((item) => item.candidateId), ...transferAssignments.map((item) => item.candidateId)])];
  const candidates = candidateIds.length ? await db.select({ id: onboardingProfile.userId, data: onboardingProfile.data })
    .from(onboardingProfile).where(inArray(onboardingProfile.userId, candidateIds)) : [];
  const name = (id: string | null, list: typeof agents) => {
    const profile = list.find((item) => item.id === id)?.data;
    return [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || "Non renseigné";
  };
  return Response.json({
    agency: head.organizationName, total, completed: counts?.completed ?? 0, active: counts?.active ?? 0, page, pageCount,
    cases: cases.map((item) => ({ ...item, candidateName: name(item.candidateId, candidates), agentName: name(item.agentId, agents) })),
    requests: requests.map((item) => ({ ...item,
      candidateName: name(transferAssignments.find((a) => a.id === item.assignmentId)?.candidateId ?? null, candidates),
      requesterName: name(item.requesterId, agents), targetName: name(item.targetId, agents),
    })),
  }, { headers: { "Cache-Control": "no-store" } });
}
