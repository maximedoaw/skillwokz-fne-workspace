import { headers } from "next/headers";
import { redirect } from "next/navigation";

import type { FneAgentAssignedCase } from "@/components/espace/fne-agent-assigned-cases";
import {
  FneAgentWorkspace,
  type FneAgentDashboardOverdueCase,
  type FneAgentDashboardRecentValidation,
} from "@/components/espace/fne-agent-workspace";
import { auth } from "@/lib/auth";
import {
  getAgentAssignmentOverview,
  isFneAssignmentSimulationEnabled,
} from "@/lib/beneficiary-agent-assignment";

export default async function FneAgentDashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/connexion");
  }

  const overview = await getAgentAssignmentOverview(session.user.id, true);
  const cases: FneAgentAssignedCase[] = overview.assignments.map(
    (assignment) => ({
      id: assignment.id,
      candidateName: assignment.candidateName,
      targetRole: assignment.targetRole,
      city: assignment.city,
      region: assignment.region,
      assignmentStatus: assignment.status,
      assignedAt:
        assignment.assignedAt?.toISOString() ??
        assignment.queuedAt.toISOString(),
      decidedAt: assignment.decidedAt?.toISOString() ?? null,
      reviewDecision: assignment.reviewDecision,
      reviewNote: assignment.reviewNote,
      missingDocuments: assignment.missingDocuments,
      matricule: assignment.matricule,
      diagnosticSummary: assignment.diagnosticSummary,
      beneficiaryProfile: assignment.beneficiaryProfile,
    }),
  );
  const recentlyValidated: FneAgentDashboardRecentValidation[] =
    overview.recentlyValidated.map((assignment) => ({
      id: assignment.id,
      candidateName: assignment.candidateName,
      targetRole: assignment.targetRole,
      city: assignment.city,
      region: assignment.region,
      decidedAt: assignment.decidedAt.toISOString(),
    }));
  const overdueQueue: FneAgentDashboardOverdueCase[] =
    overview.overdueQueue.map((assignment) => ({
      id: assignment.id,
      candidateName: assignment.candidateName,
      targetRole: assignment.targetRole,
      city: assignment.city,
      region: assignment.region,
      queuedAt: assignment.queuedAt.toISOString(),
    }));

  return (
    <FneAgentWorkspace
      section="dashboard"
      dashboardData={{
        cases,
        recentlyValidated,
        overdueQueue,
        overdueQueuedCount: overview.overdueQueuedCount,
        activeCount: overview.activeCount,
        queuedCount: overview.queuedCount,
        simulationEnabled: isFneAssignmentSimulationEnabled(),
      }}
    />
  );
}
