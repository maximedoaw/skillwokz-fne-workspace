import "server-only";

import type { DiagnosticContextMessage } from "@/lib/skillwokz-diagnostic";

export interface DiagnosticSessionRequest {
  contextMessages: DiagnosticContextMessage[];
  includeCv: boolean;
}

export async function readDiagnosticSessionRequest(
  request: Request,
): Promise<DiagnosticSessionRequest | Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("contextMessages" in body) ||
    ("includeCv" in body && typeof body.includeCv !== "boolean")
  ) {
    return Response.json(
      { error: "Le contexte de conversation ou le consentement au CV est invalide." },
      { status: 400 },
    );
  }
  const contextMessages = body.contextMessages;
  if (!Array.isArray(contextMessages) || contextMessages.length > 100) {
    return Response.json(
      { error: "Le contexte de conversation est invalide." },
      { status: 422 },
    );
  }

  let totalCharacters = 0;
  const normalized: DiagnosticContextMessage[] = [];
  for (const message of contextMessages) {
    if (
      !message ||
      typeof message !== "object" ||
      !("role" in message) ||
      !("content" in message) ||
      (message.role !== "user" && message.role !== "assistant") ||
      typeof message.content !== "string" ||
      message.content.trim().length === 0 ||
      message.content.length > 4000
    ) {
      return Response.json(
        { error: "Un message du contexte est invalide." },
        { status: 422 },
      );
    }
    totalCharacters += message.content.length;
    normalized.push({
      role: message.role,
      content: message.content.trim(),
    });
  }

  if (totalCharacters > 60_000) {
    return Response.json(
      { error: "Le contexte de conversation est trop volumineux." },
      { status: 413 },
    );
  }

  return {
    contextMessages: normalized,
    includeCv: "includeCv" in body && body.includeCv === true,
  };
}
