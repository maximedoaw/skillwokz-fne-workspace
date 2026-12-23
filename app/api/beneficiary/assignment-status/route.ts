import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import {
  getBeneficiaryAgentAssignment,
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
      { enabled, assignment: null, queuePosition: null },
      { headers: noCacheHeaders },
    );
  }

  const assignment = await getBeneficiaryAgentAssignment(session.user.id);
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
            queuedAt: assignment.queuedAt.toISOString(),
            assignedAt: assignment.assignedAt?.toISOString() ?? null,
            decidedAt: assignment.decidedAt?.toISOString() ?? null,
          }
        : null,
      queuePosition: assignment
        ? await getBeneficiaryQueuePosition(assignment)
        : null,
    },
    { headers: noCacheHeaders },
  );
}
