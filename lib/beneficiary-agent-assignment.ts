import "server-only";

import { and, asc, count, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  beneficiaryAgentAssignment,
  onboardingProfile,
} from "@/lib/db/schema";
import { FNE_ACTIVE_CASE_LIMIT } from "@/lib/fne-agent-assignment-constants";
import { fneAgencyDirectory, type OnboardingDraft } from "@/lib/onboarding";

export type BeneficiaryAgentAssignment = {
  id: string;
  candidateUserId: string;
  agentUserId: string | null;
  region: string;
  city: string;
  status: "queued" | "assigned" | "completed";
  queuedAt: Date;
  createdAt: Date;
  assignedAt: Date | null;
  completedAt: Date | null;
};

type PromotedAssignment = {
  id: string;
  candidate_user_id: string;
  agent_user_id: string;
};

export function isFneAssignmentSimulationEnabled() {
  return process.env.NODE_ENV === "development";
}

export async function ensureBeneficiaryAgentAssignment(
  candidateUserId: string,
  profile: OnboardingDraft,
) {
  if (!isFneAssignmentSimulationEnabled()) return null;
  if (
    profile.profileType !== "beneficiary" ||
    !profile.region ||
    !profile.city ||
    !fneAgencyDirectory.some(
      (agency) =>
        agency.region === profile.region && agency.city === profile.city,
    )
  ) {
    throw new Error("Cannot assign a beneficiary without a valid FNE zone.");
  }

  await db
    .insert(beneficiaryAgentAssignment)
    .values({
      id: crypto.randomUUID(),
      candidateUserId,
      region: profile.region,
      city: profile.city,
      status: "queued",
    })
    .onConflictDoNothing({
      target: beneficiaryAgentAssignment.candidateUserId,
    });

  await promoteQueuedAssignments(profile.region, profile.city);
  return getBeneficiaryAgentAssignment(candidateUserId);
}

export async function getBeneficiaryAgentAssignment(candidateUserId: string) {
  if (!isFneAssignmentSimulationEnabled()) return null;

  const [assignment] = await db
    .select({
      id: beneficiaryAgentAssignment.id,
      candidateUserId: beneficiaryAgentAssignment.candidateUserId,
      agentUserId: beneficiaryAgentAssignment.agentUserId,
      region: beneficiaryAgentAssignment.region,
      city: beneficiaryAgentAssignment.city,
      status: beneficiaryAgentAssignment.status,
      queuedAt: beneficiaryAgentAssignment.queuedAt,
      createdAt: beneficiaryAgentAssignment.createdAt,
      assignedAt: beneficiaryAgentAssignment.assignedAt,
      completedAt: beneficiaryAgentAssignment.completedAt,
    })
    .from(beneficiaryAgentAssignment)
    .where(eq(beneficiaryAgentAssignment.candidateUserId, candidateUserId))
    .limit(1);

  return assignment ?? null;
}

export async function getBeneficiaryQueuePosition(
  assignment: BeneficiaryAgentAssignment,
) {
  if (
    !isFneAssignmentSimulationEnabled() ||
    assignment.status !== "queued"
  ) {
    return null;
  }

  const [position] = await db
    .select({ value: count() })
    .from(beneficiaryAgentAssignment)
    .where(
      and(
        eq(beneficiaryAgentAssignment.region, assignment.region),
        eq(beneficiaryAgentAssignment.city, assignment.city),
        eq(beneficiaryAgentAssignment.status, "queued"),
        sql`(${beneficiaryAgentAssignment.queuedAt}, ${beneficiaryAgentAssignment.createdAt}, ${beneficiaryAgentAssignment.id}) <= (${assignment.queuedAt}, ${assignment.createdAt}, ${assignment.id})`,
      ),
    );

  return position?.value ?? null;
}

export async function promoteQueuedAssignments(region: string, city: string) {
  if (!isFneAssignmentSimulationEnabled()) return 0;

  const promoted = await db.execute<PromotedAssignment>(
    sql`
      WITH zone_lock AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(hashtext(${region}), hashtext(${city}))
      ),
      active_agent_load AS MATERIALIZED (
        SELECT
          profiles.user_id,
          count(assignments.id)::int AS active_count
        FROM onboarding_profile AS profiles
        CROSS JOIN zone_lock
        LEFT JOIN ${beneficiaryAgentAssignment} AS assignments
          ON assignments.agent_user_id = profiles.user_id
          AND assignments.status = 'assigned'
        WHERE profiles.completed_at IS NOT NULL
          AND profiles.data->>'profileType' = 'fne_agent'
          AND profiles.data->>'region' = ${region}
          AND profiles.data->>'city' = ${city}
        GROUP BY profiles.user_id
      ),
      available_slots AS MATERIALIZED (
        SELECT
          agents.user_id,
          row_number() OVER (
            ORDER BY slot.level, agents.user_id
          ) AS slot_number
        FROM active_agent_load AS agents
        CROSS JOIN LATERAL generate_series(
          agents.active_count + 1,
          ${FNE_ACTIVE_CASE_LIMIT}
        ) AS slot(level)
      ),
      locked_queue AS MATERIALIZED (
        SELECT
          queue.id,
          queue.queued_at,
          queue.created_at
        FROM ${beneficiaryAgentAssignment} AS queue
        CROSS JOIN zone_lock
        WHERE queue.region = ${region}
          AND queue.city = ${city}
          AND queue.status = 'queued'
        ORDER BY queue.queued_at, queue.created_at, queue.id
        FOR UPDATE OF queue
      ),
      ranked_queue AS MATERIALIZED (
        SELECT
          id,
          row_number() OVER (
            ORDER BY queued_at, created_at, id
          ) AS queue_number
        FROM locked_queue
      ),
      assignments_to_promote AS (
        SELECT queue.id, slots.user_id AS agent_user_id
        FROM ranked_queue AS queue
        JOIN available_slots AS slots
          ON slots.slot_number = queue.queue_number
      )
      UPDATE ${beneficiaryAgentAssignment} AS assignments
      SET
        agent_user_id = assignments_to_promote.agent_user_id,
        status = 'assigned',
        assigned_at = now(),
        updated_at = now()
      FROM assignments_to_promote
      WHERE assignments.id = assignments_to_promote.id
      RETURNING
        assignments.id,
        assignments.candidate_user_id,
        assignments.agent_user_id
    `,
    "objects",
  );

  return promoted.length;
}

export async function completeBeneficiaryAgentAssignment(
  assignmentId: string,
  agentUserId: string,
) {
  if (!isFneAssignmentSimulationEnabled()) return null;

  const [completed] = await db
    .update(beneficiaryAgentAssignment)
    .set({
      status: "completed",
      completedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(beneficiaryAgentAssignment.id, assignmentId),
        eq(beneficiaryAgentAssignment.agentUserId, agentUserId),
        eq(beneficiaryAgentAssignment.status, "assigned"),
      ),
    )
    .returning({
      region: beneficiaryAgentAssignment.region,
      city: beneficiaryAgentAssignment.city,
    });

  if (!completed) {
    const [alreadyCompleted] = await db
      .select({
        region: beneficiaryAgentAssignment.region,
        city: beneficiaryAgentAssignment.city,
      })
      .from(beneficiaryAgentAssignment)
      .where(
        and(
          eq(beneficiaryAgentAssignment.id, assignmentId),
          eq(beneficiaryAgentAssignment.agentUserId, agentUserId),
          eq(beneficiaryAgentAssignment.status, "completed"),
        ),
      )
      .limit(1);
    if (!alreadyCompleted) return null;

    await promoteQueuedAssignments(
      alreadyCompleted.region,
      alreadyCompleted.city,
    );
    return alreadyCompleted;
  }

  await promoteQueuedAssignments(completed.region, completed.city);
  return completed;
}

export async function getAgentAssignmentOverview(agentUserId: string) {
  if (!isFneAssignmentSimulationEnabled()) {
    return { assignments: [], activeCount: 0, queuedCount: 0 };
  }

  const [agentProfile] = await db
    .select({ data: onboardingProfile.data })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, agentUserId))
    .limit(1);

  const region = agentProfile?.data.region;
  const city = agentProfile?.data.city;
  if (!region || !city) {
    return { assignments: [], activeCount: 0, queuedCount: 0 };
  }

  await promoteQueuedAssignments(region, city);

  const assignments = await db
    .select({
      id: beneficiaryAgentAssignment.id,
      candidateUserId: beneficiaryAgentAssignment.candidateUserId,
      region: beneficiaryAgentAssignment.region,
      city: beneficiaryAgentAssignment.city,
      queuedAt: beneficiaryAgentAssignment.queuedAt,
      assignedAt: beneficiaryAgentAssignment.assignedAt,
      status: beneficiaryAgentAssignment.status,
    })
    .from(beneficiaryAgentAssignment)
    .where(
      and(
        eq(beneficiaryAgentAssignment.agentUserId, agentUserId),
        eq(beneficiaryAgentAssignment.status, "assigned"),
      ),
    )
    .orderBy(
      asc(beneficiaryAgentAssignment.assignedAt),
      asc(beneficiaryAgentAssignment.queuedAt),
    );

  const [queue] = await db
    .select({ queuedCount: count() })
    .from(beneficiaryAgentAssignment)
    .where(
      and(
        eq(beneficiaryAgentAssignment.region, region),
        eq(beneficiaryAgentAssignment.city, city),
        eq(beneficiaryAgentAssignment.status, "queued"),
      ),
    );

  return {
    assignments,
    activeCount: assignments.length,
    queuedCount: queue?.queuedCount ?? 0,
  };
}
