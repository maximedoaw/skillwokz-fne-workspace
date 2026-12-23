import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import {
  getBeneficiaryAgentAssignment,
  getBeneficiaryAgentAssignmentReviewHistory,
  getBeneficiaryQueuePosition,
  isFneAssignmentSimulationEnabled,
} from "@/lib/beneficiary-agent-assignment";

const noCacheHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401, headers: noCacheHeaders },
    );
  }

  const enabled = isFneAssignmentSimulationEnabled();
  if (!enabled) {
    return Response.json(
      { enabled, assignment: null, reviewHistory: [], queuePosition: null },
      { headers: noCacheHeaders },
    );
  }

  const assignment = await getBeneficiaryAgentAssignment(session.user.id);
  const reviewHistory = assignment
    ? await getBeneficiaryAgentAssignmentReviewHistory(assignment.id)
    : [];
  return Response.json(
    {
      enabled,
      assignment: assignment
        ? {
            status: assignment.status,
            reviewDecision: assignment.reviewDecision,
            reviewNote: assignment.reviewNote,
            missingDocuments: assignment.missingDocuments,
            matricule: assignment.matricule,
            region: assignment.region,
            city: assignment.city,
            agency: assignment.agency,
            queuedAt: assignment.queuedAt.toISOString(),
            assignedAt: assignment.assignedAt?.toISOString() ?? null,
            decidedAt: assignment.decidedAt?.toISOString() ?? null,
          }
        : null,
      reviewHistory: reviewHistory.map((event) => ({
        ...event,
        createdAt: event.createdAt.toISOString(),
      })),
      queuePosition: assignment
        ? await getBeneficiaryQueuePosition(assignment)
        : null,
    },
    { headers: noCacheHeaders },
  );
}
