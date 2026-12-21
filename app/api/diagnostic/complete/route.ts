import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

import { appendChatDiagnosticMessages } from "@/lib/diagnostic-conversations";
import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  diagnosticSessionCookieName,
  verifyDiagnosticSession,
} from "@/lib/diagnostic-session-cookie";
import {
  sendDiagnosticMessage,
  SkillwokzDiagnosticError,
} from "@/lib/skillwokz-diagnostic";

export async function POST() {
  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
  }

  const cookieStore = await cookies();
  const sessionId = verifyDiagnosticSession(
    access.userId,
    cookieStore.get(diagnosticSessionCookieName)?.value,
  );
  if (!sessionId) {
    return Response.json(
      { error: "La conversation est introuvable. Recharge la page pour en démarrer une nouvelle." },
      { status: 404 },
    );
  }

  try {
    const message = await sendDiagnosticMessage(
      sessionId,
      "J’ai terminé le diagnostic.",
    );
    try {
      await appendChatDiagnosticMessages(access.userId, sessionId, [
        {
          id: randomUUID(),
          role: "user",
          content: "J’ai terminé le diagnostic.",
          createdAt: new Date().toISOString(),
          source: "text",
        },
        {
          id: message.id,
          role: message.role,
          content: message.content,
          createdAt: message.createdAt,
          source: "text",
        },
      ]);
    } catch (error) {
      console.error("diagnostic_chat_transcript_save_failed", error);
      return Response.json(
        { error: "La synthèse a été générée, mais l’historique du chat n’a pas pu être enregistré." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(message, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!(error instanceof SkillwokzDiagnosticError)) {
      throw error;
    }
    return Response.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
