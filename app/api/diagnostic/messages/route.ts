import { cookies } from "next/headers";

import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  diagnosticSessionCookieName,
  verifyDiagnosticSession,
} from "@/lib/diagnostic-session-cookie";
import {
  sendDiagnosticMessage,
  SkillwokzDiagnosticError,
} from "@/lib/skillwokz-diagnostic";

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("content" in body) ||
    typeof body.content !== "string" ||
    body.content.trim().length === 0 ||
    body.content.length > 4000
  ) {
    return Response.json(
      { error: "Le message doit contenir entre 1 et 4 000 caractères." },
      { status: 422 },
    );
  }

  try {
    const message = await sendDiagnosticMessage(sessionId, body.content.trim());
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
