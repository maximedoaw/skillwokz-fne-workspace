import "server-only";

import { and, asc, count, desc, eq, inArray, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  beneficiaryAgentAssignment,
  beneficiaryAgentAssignmentReviewEvent,
  onboardingProfile,
} from "@/lib/db/schema";
import {
  FNE_ACTIVE_CASE_LIMIT,
  FNE_QUEUE_OVERDUE_AFTER_MS,
} from "@/lib/fne-agent-assignment-constants";
import type { FnePhysicalDossierDocumentId } from "@/lib/fne-physical-dossier";
import {
  findFneAgency,
  fneAgencyDirectory,
  type FneAgency,
  type OnboardingDraft,
} from "@/lib/onboarding";

export type BeneficiaryAgentReviewDecision =
  | "approved"
  | "needs_documents";

export type BeneficiaryAgentReviewHistoryEntry = {
  id: string;
  action: "approved" | "needs_documents" | "message";
  missingDocuments: string[];
  note: string | null;
  createdAt: Date;
};

export type BeneficiaryAgentAssignment = {
  id: string;
  candidateUserId: string;
  agentUserId: string | null;
  region: string;
  city: string;
  diagnosticSummary: string | null;
  reviewDecision: BeneficiaryAgentReviewDecision | null;
  reviewNote: string | null;
  missingDocuments: string[];
  matricule: string | null;
  decidedAt: Date | null;
  agency: FneAgency | null;
  status: "queued" | "assigned" | "completed";
  queuedAt: Date;
  createdAt: Date;
  assignedAt: Date | null;
  completedAt: Date | null;
};

export type BeneficiaryAssignmentProfile = {
  profileType: "beneficiary" | "entrepreneur";
  projectSector: string | null;
  projectDescription: string | null;
  projectProblem: string | null;
  projectCustomers: string | null;
  situation: string | null;
  goal: string | null;
  diploma: string | null;
  targetRole: string;
  skills: string[];
  focusAreas: string[];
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
  diagnosticSummary?: string | null,
) {
  if (!isFneAssignmentSimulationEnabled()) return null;
  const summary = diagnosticSummary?.trim() || null;
  if (
    (profile.profileType !== "beneficiary" && profile.profileType !== "entrepreneur") ||
    profile.consent !== true ||
    !profile.region ||
    !profile.city ||
    !fneAgencyDirectory.some(
      (agency) =>
        agency.region === profile.region && agency.city === profile.city,
    )
  ) {
    throw new Error("Cannot assign a beneficiary without consent and a valid FNE zone.");
  }

  await db
    .insert(beneficiaryAgentAssignment)
    .values({
      id: crypto.randomUUID(),
      candidateUserId,
      region: profile.region,
      city: profile.city,
      diagnosticSummary: summary,
      status: "queued",
    })
    .onConflictDoUpdate({
      target: beneficiaryAgentAssignment.candidateUserId,
      set: {
        diagnosticSummary: sql`coalesce(excluded.diagnostic_summary, ${beneficiaryAgentAssignment.diagnosticSummary})`,
        updatedAt: new Date(),
      },
    });

  const assignment = await getBeneficiaryAgentAssignment(candidateUserId);
  if (!assignment) {
    throw new Error("The beneficiary assignment could not be created.");
  }
  await promoteQueuedAssignments(assignment.region, assignment.city);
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
      diagnosticSummary: beneficiaryAgentAssignment.diagnosticSummary,
      reviewDecision: beneficiaryAgentAssignment.reviewDecision,
      reviewNote: beneficiaryAgentAssignment.reviewNote,
      missingDocuments: beneficiaryAgentAssignment.missingDocuments,
      matricule: beneficiaryAgentAssignment.matricule,
      decidedAt: beneficiaryAgentAssignment.decidedAt,
      status: beneficiaryAgentAssignment.status,
      queuedAt: beneficiaryAgentAssignment.queuedAt,
      createdAt: beneficiaryAgentAssignment.createdAt,
      assignedAt: beneficiaryAgentAssignment.assignedAt,
      completedAt: beneficiaryAgentAssignment.completedAt,
    })
    .from(beneficiaryAgentAssignment)
    .where(eq(beneficiaryAgentAssignment.candidateUserId, candidateUserId))
    .limit(1);

  if (!assignment) return null;

  const [agentProfile] = assignment.agentUserId
    ? await db
        .select({ data: onboardingProfile.data })
        .from(onboardingProfile)
        .where(eq(onboardingProfile.userId, assignment.agentUserId))
        .limit(1)
    : [];
  const agency = findFneAgency(
    agentProfile?.data.organizationName,
    assignment.region,
    assignment.city,
  );

  return { ...assignment, agency };
}

export async function getBeneficiaryAgentAssignmentReviewHistory(
  assignmentId: string,
) {
  if (!isFneAssignmentSimulationEnabled()) return [];

  return db
    .select({
      id: beneficiaryAgentAssignmentReviewEvent.id,
      action: beneficiaryAgentAssignmentReviewEvent.action,
      missingDocuments:
        beneficiaryAgentAssignmentReviewEvent.missingDocuments,
      note: beneficiaryAgentAssignmentReviewEvent.note,
      createdAt: beneficiaryAgentAssignmentReviewEvent.createdAt,
    })
    .from(beneficiaryAgentAssignmentReviewEvent)
    .where(
      eq(beneficiaryAgentAssignmentReviewEvent.assignmentId, assignmentId),
    )
    .orderBy(
      asc(beneficiaryAgentAssignmentReviewEvent.createdAt),
      asc(beneficiaryAgentAssignmentReviewEvent.id),
    );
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
          count(assignments.id) FILTER (
            WHERE assignments.status = 'assigned'
          )::int AS active_count,
          max(assignments.assigned_at) AS last_assigned_at
        FROM onboarding_profile AS profiles
        CROSS JOIN zone_lock
        LEFT JOIN ${beneficiaryAgentAssignment} AS assignments
          ON assignments.agent_user_id = profiles.user_id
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
            ORDER BY
              slot.level,
              agents.last_assigned_at NULLS FIRST,
              agents.user_id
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

export async function reviewBeneficiaryAgentAssignment(
  assignmentId: string,
  agentUserId: string,
  decision: BeneficiaryAgentReviewDecision,
  missingDocuments: FnePhysicalDossierDocumentId[],
  reviewNote: string | null,
) {
  if (!isFneAssignmentSimulationEnabled()) return null;

  type ReviewedAssignment = {
    id: string;
    region: string;
    city: string;
    status: "completed";
    reviewDecision: BeneficiaryAgentReviewDecision;
    reviewNote: string | null;
    missingDocuments: string[];
    matricule: string | null;
  };

  const [completed] = await db.execute<ReviewedAssignment>(
    sql`
      WITH reviewed AS (
        UPDATE ${beneficiaryAgentAssignment}
        SET
          status = 'completed',
          completed_at = now(),
          review_decision = ${decision},
          review_note = ${reviewNote},
          missing_documents = ${JSON.stringify(missingDocuments)}::jsonb,
          matricule = CASE
            WHEN ${decision} = 'approved'
              THEN 'FNE-DEV-' || upper(replace(${beneficiaryAgentAssignment.id}, '-', ''))
            ELSE NULL
          END,
          decided_at = now(),
          updated_at = now()
        WHERE ${beneficiaryAgentAssignment.id} = ${assignmentId}
          AND ${beneficiaryAgentAssignment.agentUserId} = ${agentUserId}
          AND (
            ${beneficiaryAgentAssignment.status} = 'assigned'
            OR (
              ${beneficiaryAgentAssignment.status} = 'completed'
              AND ${beneficiaryAgentAssignment.reviewDecision} = 'needs_documents'
            )
          )
        RETURNING
          ${beneficiaryAgentAssignment.id} AS id,
          ${beneficiaryAgentAssignment.region} AS region,
          ${beneficiaryAgentAssignment.city} AS city,
          ${beneficiaryAgentAssignment.status} AS status,
          ${beneficiaryAgentAssignment.reviewDecision} AS "reviewDecision",
          ${beneficiaryAgentAssignment.reviewNote} AS "reviewNote",
          ${beneficiaryAgentAssignment.missingDocuments} AS "missingDocuments",
          ${beneficiaryAgentAssignment.matricule} AS matricule
      ),
      logged AS (
        INSERT INTO ${beneficiaryAgentAssignmentReviewEvent} (
          id,
          assignment_id,
          agent_user_id,
          action,
          missing_documents,
          note
        )
        SELECT
          ${crypto.randomUUID()},
          id,
          ${agentUserId},
          "reviewDecision"::text,
          "missingDocuments",
          "reviewNote"
        FROM reviewed
        RETURNING assignment_id
      )
      SELECT reviewed.*
      FROM reviewed
      INNER JOIN logged ON logged.assignment_id = reviewed.id
    `,
    "objects",
  );

  if (!completed) {
    const [alreadyReviewed] = await db
      .select({
        region: beneficiaryAgentAssignment.region,
        city: beneficiaryAgentAssignment.city,
        status: beneficiaryAgentAssignment.status,
        reviewDecision: beneficiaryAgentAssignment.reviewDecision,
        reviewNote: beneficiaryAgentAssignment.reviewNote,
        missingDocuments: beneficiaryAgentAssignment.missingDocuments,
        matricule: beneficiaryAgentAssignment.matricule,
      })
      .from(beneficiaryAgentAssignment)
      .where(
        and(
          eq(beneficiaryAgentAssignment.id, assignmentId),
          eq(beneficiaryAgentAssignment.agentUserId, agentUserId),
          eq(beneficiaryAgentAssignment.status, "completed"),
          eq(beneficiaryAgentAssignment.reviewDecision, decision),
        ),
      )
      .limit(1);
    if (
      !alreadyReviewed ||
      JSON.stringify(alreadyReviewed.missingDocuments) !==
        JSON.stringify(missingDocuments) ||
      (reviewNote !== null && alreadyReviewed.reviewNote !== reviewNote)
    ) {
      return null;
    }

    return alreadyReviewed;
  }

  await promoteQueuedAssignments(completed.region, completed.city);
  return completed;
}

export async function getAgentAssignmentOverview(
  agentUserId: string,
  includeDashboardCollections = false,
) {
  if (!isFneAssignmentSimulationEnabled()) {
    return {
      assignments: [],
      activeCount: 0,
      queuedCount: 0,
      overdueQueuedCount: 0,
      overdueQueue: [],
      recentlyValidated: [],
    };
  }

  const [agentProfile] = await db
    .select({ data: onboardingProfile.data })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, agentUserId))
    .limit(1);

  const region = agentProfile?.data.region;
  const city = agentProfile?.data.city;
  if (!region || !city) {
    return {
      assignments: [],
      activeCount: 0,
      queuedCount: 0,
      overdueQueuedCount: 0,
      overdueQueue: [],
      recentlyValidated: [],
    };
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
      diagnosticSummary: beneficiaryAgentAssignment.diagnosticSummary,
      reviewDecision: beneficiaryAgentAssignment.reviewDecision,
      reviewNote: beneficiaryAgentAssignment.reviewNote,
      missingDocuments: beneficiaryAgentAssignment.missingDocuments,
      matricule: beneficiaryAgentAssignment.matricule,
      decidedAt: beneficiaryAgentAssignment.decidedAt,
    })
    .from(beneficiaryAgentAssignment)
    .where(
      and(
        eq(beneficiaryAgentAssignment.agentUserId, agentUserId),
        inArray(beneficiaryAgentAssignment.status, ["assigned", "completed"]),
      ),
    )
    .orderBy(
      asc(beneficiaryAgentAssignment.assignedAt),
      asc(beneficiaryAgentAssignment.queuedAt),
    );
  const overdueBefore = new Date(Date.now() - FNE_QUEUE_OVERDUE_AFTER_MS);
  const [queue] = await db
    .select({
      queuedCount: count(),
      overdueQueuedCount:
        sql<number>`count(*) filter (where ${beneficiaryAgentAssignment.queuedAt} < ${overdueBefore})`.mapWith(
          Number,
        ),
    })
    .from(beneficiaryAgentAssignment)
    .where(
      and(
        eq(beneficiaryAgentAssignment.region, region),
        eq(beneficiaryAgentAssignment.city, city),
        eq(beneficiaryAgentAssignment.status, "queued"),
      ),
    );

  const recentlyValidated = includeDashboardCollections
    ? await db
        .select({
          id: beneficiaryAgentAssignment.id,
          candidateUserId: beneficiaryAgentAssignment.candidateUserId,
          city: beneficiaryAgentAssignment.city,
          region: beneficiaryAgentAssignment.region,
          decidedAt: beneficiaryAgentAssignment.decidedAt,
          updatedAt: beneficiaryAgentAssignment.updatedAt,
        })
        .from(beneficiaryAgentAssignment)
        .where(
          and(
            eq(beneficiaryAgentAssignment.agentUserId, agentUserId),
            eq(beneficiaryAgentAssignment.status, "completed"),
            eq(beneficiaryAgentAssignment.reviewDecision, "approved"),
          ),
        )
        .orderBy(
          desc(
            sql`coalesce(${beneficiaryAgentAssignment.decidedAt}, ${beneficiaryAgentAssignment.updatedAt})`,
          ),
          desc(beneficiaryAgentAssignment.id),
        )
        .limit(5)
    : [];
  const overdueQueue = includeDashboardCollections
    ? await db
        .select({
          id: beneficiaryAgentAssignment.id,
          candidateUserId: beneficiaryAgentAssignment.candidateUserId,
          city: beneficiaryAgentAssignment.city,
          region: beneficiaryAgentAssignment.region,
          queuedAt: beneficiaryAgentAssignment.queuedAt,
        })
        .from(beneficiaryAgentAssignment)
        .where(
          and(
            eq(beneficiaryAgentAssignment.region, region),
            eq(beneficiaryAgentAssignment.city, city),
            eq(beneficiaryAgentAssignment.status, "queued"),
            lt(beneficiaryAgentAssignment.queuedAt, overdueBefore),
          ),
        )
        .orderBy(
          asc(beneficiaryAgentAssignment.queuedAt),
          asc(beneficiaryAgentAssignment.createdAt),
          asc(beneficiaryAgentAssignment.id),
        )
        .limit(5)
    : [];

  const candidateIds = [
    ...new Set([
      ...assignments.map((assignment) => assignment.candidateUserId),
      ...recentlyValidated.map((assignment) => assignment.candidateUserId),
      ...overdueQueue.map((assignment) => assignment.candidateUserId),
    ]),
  ];
  const candidateProfiles = candidateIds.length
    ? await db
        .select({
          userId: onboardingProfile.userId,
          data: onboardingProfile.data,
        })
        .from(onboardingProfile)
        .where(inArray(onboardingProfile.userId, candidateIds))
    : [];
  const profilesByUserId = new Map(
    candidateProfiles.map((profile) => [profile.userId, profile.data]),
  );

  const getProfile = (candidateUserId: string) =>
    profilesByUserId.get(candidateUserId);

  return {
    assignments: assignments.map((assignment) => {
      const profile = getProfile(assignment.candidateUserId);
      return {
        ...assignment,
        candidateName: getCandidateName(profile),
        targetRole: getCandidateTargetRole(profile),
        beneficiaryProfile: {
          profileType: profile?.profileType === "entrepreneur" ? "entrepreneur" : "beneficiary",
          projectSector: profile?.sector ?? null,
          projectDescription: profile?.projectDescription ?? null,
          projectProblem: profile?.projectProblem ?? null,
          projectCustomers: profile?.projectCustomers ?? null,
          situation: profile?.situation ?? null,
          goal:
            profile?.goal === "Autre"
              ? profile.customGoal ?? null
              : profile?.goal ?? null,
          diploma: profile?.diploma ?? null,
          targetRole: getCandidateTargetRole(profile),
          skills: profile?.skills ?? [],
          focusAreas: profile?.focusAreas ?? [],
        } satisfies BeneficiaryAssignmentProfile,
      };
    }),
    activeCount: assignments.filter((assignment) => assignment.status === "assigned").length,
    queuedCount: queue?.queuedCount ?? 0,
    overdueQueuedCount: queue?.overdueQueuedCount ?? 0,
    overdueQueue: overdueQueue.map((assignment) => ({
      ...assignment,
      candidateName: getCandidateName(getProfile(assignment.candidateUserId)),
      targetRole: getCandidateTargetRole(
        getProfile(assignment.candidateUserId),
      ),
    })),
    recentlyValidated: recentlyValidated.map((assignment) => ({
      ...assignment,
      candidateName: getCandidateName(getProfile(assignment.candidateUserId)),
      targetRole: getCandidateTargetRole(
        getProfile(assignment.candidateUserId),
      ),
      decidedAt: assignment.decidedAt ?? assignment.updatedAt,
    })),
  };
}

function getCandidateName(profile: OnboardingDraft | undefined) {
  return (
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    "Chercheur·euse de test"
  );
}

function getCandidateTargetRole(profile: OnboardingDraft | undefined) {
  if (profile?.profileType === "entrepreneur") {
    return profile.projectName || profile.organizationName || "Projet à préciser";
  }
  return profile?.targetRole === "Autre"
    ? profile.customTargetRole || "Métier à préciser"
    : profile?.targetRole || "Métier à préciser";
}
