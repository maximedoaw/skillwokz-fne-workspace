import { desc, eq } from "drizzle-orm";

import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  ensureBeneficiaryAgentAssignment,
  getBeneficiaryQueuePosition,
  isFneAssignmentSimulationEnabled,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import {
  beneficiaryDiagnosticConversation,
} from "@/lib/db/schema";
import { fneAgencyDirectory, isOnboardingComplete } from "@/lib/onboarding";
import { generateEntrepreneurBusinessModelReport, SkillwokzDiagnosticError } from "@/lib/skillwokz-diagnostic";
import type { StoredDiagnosticMessage } from "@/lib/diagnostic-conversations";

const diagnosticFinishedMessage = "J’ai terminé le diagnostic.";

export async function POST(request: Request) {
  if (!isFneAssignmentSimulationEnabled()) {
    return Response.json(
      { error: "Le partage de synthèse est désactivé hors développement." },
      { status: 404 },
    );
  }

  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
  }
  if (!isOnboardingComplete(access.profile)) {
    return Response.json(
      { error: "Un profil chercheur·euse complet est requis." },
      { status: 403 },
    );
  }

  if (!fneAgencyDirectory.some((agency) => agency.region === access.profile.region && agency.city === access.profile.city)) {
    return Response.json({ error: "Enregistre une ville et une région desservies par le FNE dans ton profil avant la transmission." }, { status: 422 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("shareSummary" in body) ||
    body.shareSummary !== true
  ) {
    return Response.json(
      { error: "Confirme le partage de la synthèse avec un conseiller FNE." },
      { status: 422 },
    );
  }

  const conversations = await db
    .select({ messages: beneficiaryDiagnosticConversation.messages })
    .from(beneficiaryDiagnosticConversation)
    .where(
      eq(beneficiaryDiagnosticConversation.userId, access.userId),
    )
    .orderBy(desc(beneficiaryDiagnosticConversation.updatedAt))
    .limit(50);

  const completedConversation = conversations
    .map(({ messages }) => ({ messages, summary: getCompletedDiagnosticSummary(messages) }))
    .find((conversation) => conversation.summary);

  if (!completedConversation?.summary) {
    return Response.json(
      { error: "Termine le diagnostic avec Suzanne avant de partager sa synthèse." },
      { status: 409 },
    );
  }

  let diagnosticSummary = completedConversation.summary;
  if (access.profile.profileType === "entrepreneur") {
    try {
      diagnosticSummary = await generateEntrepreneurBusinessModelReport(
        access.profile,
        completedConversation.messages,
      );
    } catch (error) {
      if (!(error instanceof SkillwokzDiagnosticError)) throw error;
      return Response.json(
        { error: "Le rapport entrepreneurial n’a pas pu être préparé. Réessaie la transmission." },
        { status: error.status },
      );
    }
  }

  const assignment = await ensureBeneficiaryAgentAssignment(
    access.userId,
    access.profile,
    diagnosticSummary,
  );
  if (!assignment) {
    return Response.json(
      { error: "Le dossier n’a pas pu être transmis à un agent de ta zone." },
      { status: 503 },
    );
  }

  const queuePosition = await getBeneficiaryQueuePosition(assignment);
  return Response.json({
    status: assignment.status,
    queuePosition,
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}

function getCompletedDiagnosticSummary(
  messages: StoredDiagnosticMessage[],
) {
  let summary: string | null = null;
  for (let index = 0; index < messages.length - 1; index += 1) {
    if (
      messages[index].role === "user" &&
      messages[index].content === diagnosticFinishedMessage
    ) {
      const response = messages
        .slice(index + 1)
        .find((message) => message.role === "assistant");
      if (response?.content.trim()) {
        summary = response.content.trim();
      }
    }
  }
  return summary;
}
