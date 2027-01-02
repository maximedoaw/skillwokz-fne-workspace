import { and, count, countDistinct, desc, eq, exists, inArray, isNotNull, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  beneficiaryAgentAssignment as assignments,
  beneficiaryAgentAssignmentReviewEvent as reviews,
  beneficiaryAgentTransferRequest as transfers,
  onboardingProfile,
  user,
} from "@/lib/db/schema";
import { getFneAgencyActor } from "@/lib/fne-agency-transfers";

export async function GET(request: Request) {
  try {
    return await getOverview(request);
  } catch (error) {
    console.error("Impossible de charger le tableau de bord chef d’agence.", error);
    return Response.json(
      { error: "Impossible de charger les dossiers de l’agence. Vérifie la connexion et les migrations de la base de données." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

async function getOverview(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const head = session && await getFneAgencyActor(session.user.id);
  if (!head?.isHead) return Response.json({ error: "Chef d’agence requis." }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const requested = Number(params.get("page") ?? 1);
  if (!Number.isSafeInteger(requested) || requested < 1) {
    return Response.json({ error: "Page invalide." }, { status: 400 });
  }
  const profiles = await db.select({ id: onboardingProfile.userId, data: onboardingProfile.data, accountName: user.name })
    .from(onboardingProfile).innerJoin(user, eq(onboardingProfile.userId, user.id)).where(and(
      isNotNull(onboardingProfile.completedAt),
      sql`${onboardingProfile.data}->>'profileType' = 'fne_agent'`,
      sql`${onboardingProfile.data}->>'organizationName' = ${head.organizationName}`,
      sql`${onboardingProfile.data}->>'city' = ${head.city}`,
      sql`${onboardingProfile.data}->>'region' = ${head.region}`,
    ));
  const agents = profiles.filter((profile) => profile.data.fneAgencyRole !== "head");
  const ids = agents.map((agent) => agent.id);
  const selected = params.get("agent") || null;
  if (selected && !ids.includes(selected)) {
    return Response.json({ error: "Agent introuvable dans cette agence." }, { status: 404 });
  }
  const scope = selected ? [selected] : ids;
  const zone = and(eq(assignments.city, head.city), eq(assignments.region, head.region));
  const name = (id: string | null, list: typeof profiles) => {
    const profile = list.find((item) => item.id === id)?.data;
    return [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
      list.find((item) => item.id === id)?.accountName || "Nom non renseigné";
  };

  const currentCounts = ids.length ? await db.select({
    agentId: assignments.agentUserId,
    total: count(),
    active: sql<number>`count(*) filter (where ${assignments.status} = 'assigned')`.mapWith(Number),
  }).from(assignments).where(and(zone, inArray(assignments.agentUserId, ids)))
    .groupBy(assignments.agentUserId) : [];
  const reviewedCounts = ids.length ? await db.select({
    agentId: reviews.agentUserId, total: countDistinct(reviews.assignmentId),
  }).from(reviews).innerJoin(assignments, eq(reviews.assignmentId, assignments.id))
    .where(and(zone, inArray(reviews.agentUserId, ids), inArray(reviews.action, ["approved", "needs_documents"])))
    .groupBy(reviews.agentUserId) : [];

  const caseScope = scope.length ? and(zone, or(
    inArray(assignments.agentUserId, scope),
    exists(db.select({ id: reviews.id }).from(reviews).where(and(
      eq(reviews.assignmentId, assignments.id), inArray(reviews.agentUserId, scope),
      inArray(reviews.action, ["approved", "needs_documents"]),
    ))),
  )) : undefined;
  const [counts] = scope.length ? await db.select({ total: count() }).from(assignments).where(caseScope) : [];
  const total = counts?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 10));
  const page = Math.min(requested, pageCount);
  const cases = scope.length ? await db.select({
    id: assignments.id, candidateId: assignments.candidateUserId, agentId: assignments.agentUserId,
    status: assignments.status, decision: assignments.reviewDecision,
  }).from(assignments).where(caseScope).orderBy(desc(assignments.updatedAt), desc(assignments.id))
    .limit(10).offset((page - 1) * 10) : [];
  const selectedReviews = selected && cases.length ? await db.select({
    assignmentId: reviews.assignmentId, action: reviews.action,
  }).from(reviews).where(and(
    eq(reviews.agentUserId, selected), inArray(reviews.assignmentId, cases.map((item) => item.id)),
    inArray(reviews.action, ["approved", "needs_documents"]),
  )).orderBy(desc(reviews.createdAt), desc(reviews.id)) : [];
  const requests = await db.select({
    id: transfers.id, assignmentId: transfers.assignmentId, requesterId: transfers.requesterId,
    targetId: transfers.targetId, justification: transfers.justification, attachmentName: transfers.attachmentName,
    status: transfers.status, reviewNote: transfers.reviewNote, createdAt: transfers.createdAt,
  }).from(transfers).where(eq(transfers.agencyName, head.organizationName))
    .orderBy(desc(transfers.createdAt)).limit(100);
  const transferAssignments = requests.length ? await db.select({ id: assignments.id, candidateId: assignments.candidateUserId })
    .from(assignments).where(and(zone, inArray(assignments.id, requests.map((item) => item.assignmentId)))) : [];
  const candidateIds = [...new Set([...cases.map((item) => item.candidateId), ...transferAssignments.map((item) => item.candidateId)])];
  const candidates = candidateIds.length ? await db.select({ id: onboardingProfile.userId, data: onboardingProfile.data, accountName: user.name })
    .from(onboardingProfile).innerJoin(user, eq(onboardingProfile.userId, user.id))
    .where(inArray(onboardingProfile.userId, candidateIds)) : [];

  return Response.json({
    agency: head.organizationName, page, pageCount, total, selectedAgent: selected,
    agents: agents.map((agent) => ({
      id: agent.id, name: name(agent.id, agents), function: agent.data.fneAdvisorType ?? null,
      assigned: currentCounts.find((item) => item.agentId === agent.id)?.total ?? 0,
      active: currentCounts.find((item) => item.agentId === agent.id)?.active ?? 0,
      reviewed: reviewedCounts.find((item) => item.agentId === agent.id)?.total ?? 0,
    })),
    cases: cases.map((item) => ({
      ...item, candidateName: name(item.candidateId, candidates), agentName: name(item.agentId, agents),
      selectedReview: selectedReviews.find((review) => review.assignmentId === item.id)?.action ?? null,
    })),
    requests: requests.map((item) => ({ ...item,
      candidateName: name(transferAssignments.find((a) => a.id === item.assignmentId)?.candidateId ?? null, candidates),
      requesterName: name(item.requesterId, agents), targetName: name(item.targetId, agents),
    })),
  }, { headers: { "Cache-Control": "no-store" } });
}
