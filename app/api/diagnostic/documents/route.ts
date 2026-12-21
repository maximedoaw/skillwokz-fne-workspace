import { cookies } from "next/headers";

import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  diagnosticSessionCookieName,
  verifyDiagnosticSession,
} from "@/lib/diagnostic-session-cookie";
import {
  getDiagnosticSession,
  prepareDiagnosticApplicationDraft,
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
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const session = await getDiagnosticSession(sessionId);
    const transcript = session.messages
      .filter(
        (message) =>
          (message.role === "user" || message.role === "assistant") &&
          message.content.trim().length > 0,
      )
      .map(({ role, content }) => ({ role, content }));
    const state = await prepareDiagnosticApplicationDraft(
      sessionId,
      transcript,
    );
    return Response.json(state, {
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
