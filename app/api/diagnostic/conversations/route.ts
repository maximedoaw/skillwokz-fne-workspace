import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  getDiagnosticConversation,
  listDiagnosticConversations,
  saveVideoDiagnosticMessages,
  type StoredDiagnosticMessage,
} from "@/lib/diagnostic-conversations";

export async function GET(request: Request) {
  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
  }

  const conversationId = new URL(request.url).searchParams.get("conversationId");
  try {
    if (conversationId) {
      const conversation = await getDiagnosticConversation(
        access.userId,
        conversationId,
      );
      if (!conversation || conversation.messages.length === 0) {
        return Response.json(
          { error: "Cette conversation est introuvable." },
          { status: 404, headers: { "Cache-Control": "no-store" } },
        );
      }
      return Response.json(conversation, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const conversations = await listDiagnosticConversations(access.userId);
    return Response.json(
      conversations.filter((conversation) => conversation.messageCount > 0),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("diagnostic_conversation_history_read_failed", error);
    return Response.json(
      { error: "L’historique des conversations est momentanément indisponible." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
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
    !("conversationId" in body) ||
    typeof body.conversationId !== "string" ||
    body.conversationId.length > 64 ||
    !("messages" in body) ||
    !Array.isArray(body.messages) ||
    body.messages.length === 0 ||
    body.messages.length > 250
  ) {
    return Response.json(
      { error: "La transcription de la visioconférence est invalide." },
      { status: 422 },
    );
  }

  const messages: StoredDiagnosticMessage[] = [];
  let totalCharacters = 0;
  for (const message of body.messages) {
    if (
      !message ||
      typeof message !== "object" ||
      !("id" in message) ||
      typeof message.id !== "string" ||
      message.id.length === 0 ||
      message.id.length > 150 ||
      !("role" in message) ||
      (message.role !== "user" && message.role !== "assistant") ||
      !("content" in message) ||
      typeof message.content !== "string" ||
      !message.content.trim() ||
      message.content.length > 10_000 ||
      !("createdAt" in message) ||
      typeof message.createdAt !== "string" ||
      !Number.isFinite(Date.parse(message.createdAt))
    ) {
      return Response.json(
        { error: "Un message de la transcription est invalide." },
        { status: 422 },
      );
    }

    totalCharacters += message.content.length;
    if (totalCharacters > 120_000) {
      return Response.json(
        { error: "La transcription est trop volumineuse pour être enregistrée." },
        { status: 413 },
      );
    }

    messages.push({
      id: message.id,
      role: message.role,
      content: message.content.trim(),
      createdAt: message.createdAt,
      source: "voice",
    });
  }

  try {
    const saved = await saveVideoDiagnosticMessages(
      access.userId,
      body.conversationId,
      messages,
    );
    if (!saved) {
      return Response.json(
        { error: "Cette visioconférence est introuvable." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(
      { saved: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("diagnostic_video_transcript_save_failed", error);
    return Response.json(
      { error: "La transcription de la visioconférence n’a pas pu être enregistrée." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
