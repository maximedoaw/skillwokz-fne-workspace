import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { beneficiaryAgentAssignment as assignments, onboardingProfile } from "@/lib/db/schema";
import { FNE_ACTIVE_CASE_LIMIT } from "@/lib/fne-agent-assignment-constants";
import { isFneAssignmentSimulationEnabled } from "@/lib/beneficiary-agent-assignment";
import { specialtyForAdvisorType, type OnboardingDraft } from "@/lib/onboarding";

export async function getFneAgencyActor(userId: string) {
  if (!isFneAssignmentSimulationEnabled()) return null;
  const [profile] = await db.select({ data: onboardingProfile.data, completedAt: onboardingProfile.completedAt })
    .from(onboardingProfile).where(eq(onboardingProfile.userId, userId)).limit(1);
  if (!profile?.completedAt || profile.data.profileType !== "fne_agent" ||
    !profile.data.organizationName || !profile.data.city || !profile.data.region) return null;
  return { ...profile.data, userId, organizationName: profile.data.organizationName,
    city: profile.data.city, region: profile.data.region, isHead: profile.data.fneAgencyRole === "head" };
}

export function requiredSpecialty(profile: OnboardingDraft) {
  if (profile.profileType !== "entrepreneur") return profile.fneRequestedSpecialty || "orientation";
  if (/agric|élev|elev|pêche|peche|sylvic|agro|rural/i.test(profile.sector ?? "")) return "agropastoral";
  if (profile.entrepreneurStage === "operating" || profile.focusAreas?.some((area) => area.toLowerCase().includes("micro-entreprise"))) return "microentreprise";
  return "entrepreneuriat";
}

export async function getTransferOptions(assignmentId: string, requesterId: string) {
  const actor = await getFneAgencyActor(requesterId);
  if (!actor || actor.isHead) return null;
  const [assignment] = await db.select().from(assignments).where(eq(assignments.id, assignmentId)).limit(1);
  if (!assignment || assignment.agentUserId !== requesterId ||
    assignment.region !== actor.region || assignment.city !== actor.city ||
    !(assignment.status === "assigned" || (assignment.status === "completed" && assignment.reviewDecision === "needs_documents"))) return null;
  const [candidate] = await db.select({ data: onboardingProfile.data }).from(onboardingProfile)
    .where(eq(onboardingProfile.userId, assignment.candidateUserId)).limit(1);
  if (!candidate) return null;
  const need = requiredSpecialty(candidate.data);
  const profiles = await db.select({ id: onboardingProfile.userId, data: onboardingProfile.data }).from(onboardingProfile)
    .where(and(sql`${onboardingProfile.completedAt} is not null`,
      sql`${onboardingProfile.data}->>'profileType' = 'fne_agent'`,
      sql`${onboardingProfile.data}->>'organizationName' = ${actor.organizationName}`,
      sql`${onboardingProfile.data}->>'city' = ${actor.city}`,
      sql`${onboardingProfile.data}->>'region' = ${actor.region}`));
  const ids = profiles.map((profile) => profile.id);
  const active = ids.length ? await db.select({ agentId: assignments.agentUserId }).from(assignments)
    .where(and(inArray(assignments.agentUserId, ids), eq(assignments.status, "assigned"))) : [];
  const typeForNeed: Record<string, string> = {
    orientation: "Conseiller emploi (orientation et placement)",
    cadres: "Conseiller Emploi du Bureau Cadres",
    competences: "Expert évaluateur du Centre d’Évaluation des Compétences (CEC)",
    entrepreneuriat: "Conseiller en accompagnement entrepreneurial",
    agropastoral: "Conseiller en accompagnement agro-pastoral",
    microentreprise: "Conseiller en accompagnement des micro-entreprises",
  };
  const targets = profiles.filter(({ id, data }) => {
    if (id === requesterId || data.fneAgencyRole === "head") return false;
    const specialties = data.fneAdvisorSpecialties ?? [];
    const matches = specialties.some((item) => item === need) ||
      (candidate.data.profileType === "entrepreneur" && specialties.includes("entrepreneuriat")) ||
      data.fneAdvisorType === typeForNeed[need] ||
      (candidate.data.profileType === "entrepreneur" && specialtyForAdvisorType(data.fneAdvisorType) === "entrepreneuriat");
    return matches && active.filter((item) => item.agentId === id).length < FNE_ACTIVE_CASE_LIMIT;
  }).map(({ id, data }) => ({ id, name: [data.firstName, data.lastName].filter(Boolean).join(" ") || "Agent FNE",
    function: data.fneAdvisorType ?? "", activeCount: active.filter((item) => item.agentId === id).length }));
  return { assignment, actor, need, targets };
}
