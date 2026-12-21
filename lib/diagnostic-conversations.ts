import "server-only";

import { randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { beneficiaryDiagnosticConversation } from "@/lib/db/schema";

export type DiagnosticConversationType = "chat" | "video";

export interface StoredDiagnosticMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  source: "text" | "voice";
}

export async function createVideoDiagnosticConversation(
  userId: string,
  providerSessionId: string,
): Promise<string> {
  const id = randomUUID();
  await db
    .insert(beneficiaryDiagnosticConversation)
    .values({
      id,
      userId,
      providerSessionId,
      type: "video",
    })
    .onConflictDoNothing();

  const [conversation] = await db
    .select({ id: beneficiaryDiagnosticConversation.id })
    .from(beneficiaryDiagnosticConversation)
    .where(
      and(
        eq(beneficiaryDiagnosticConversation.userId, userId),
        eq(beneficiaryDiagnosticConversation.type, "video"),
        eq(
          beneficiaryDiagnosticConversation.providerSessionId,
          providerSessionId,
        ),
      ),
    )
    .limit(1);

  if (!conversation) {
    throw new Error("The video diagnostic conversation could not be saved.");
  }
  return conversation.id;
}

export async function appendChatDiagnosticMessages(
  userId: string,
  providerSessionId: string,
  messages: StoredDiagnosticMessage[],
): Promise<void> {
  await db
    .insert(beneficiaryDiagnosticConversation)
    .values({
      id: randomUUID(),
      userId,
      providerSessionId,
      type: "chat",
    })
    .onConflictDoNothing();

  await db
    .update(beneficiaryDiagnosticConversation)
    .set({
      messages: sql<StoredDiagnosticMessage[]>`
        ${beneficiaryDiagnosticConversation.messages} ||
        ${JSON.stringify(messages)}::jsonb
      `,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(beneficiaryDiagnosticConversation.userId, userId),
        eq(beneficiaryDiagnosticConversation.type, "chat"),
        eq(
          beneficiaryDiagnosticConversation.providerSessionId,
          providerSessionId,
        ),
      ),
    );
}

export async function saveVideoDiagnosticMessages(
  userId: string,
  conversationId: string,
  messages: StoredDiagnosticMessage[],
): Promise<boolean> {
  const [conversation] = await db
    .update(beneficiaryDiagnosticConversation)
    .set({ messages, updatedAt: new Date() })
    .where(
      and(
        eq(beneficiaryDiagnosticConversation.id, conversationId),
        eq(beneficiaryDiagnosticConversation.userId, userId),
        eq(beneficiaryDiagnosticConversation.type, "video"),
      ),
    )
    .returning({ id: beneficiaryDiagnosticConversation.id });

  return Boolean(conversation);
}

export async function listDiagnosticConversations(userId: string) {
  return db
    .select({
      id: beneficiaryDiagnosticConversation.id,
      type: beneficiaryDiagnosticConversation.type,
      createdAt: beneficiaryDiagnosticConversation.createdAt,
      updatedAt: beneficiaryDiagnosticConversation.updatedAt,
      messageCount: sql<number>`jsonb_array_length(${beneficiaryDiagnosticConversation.messages})`,
    })
    .from(beneficiaryDiagnosticConversation)
    .where(eq(beneficiaryDiagnosticConversation.userId, userId))
    .orderBy(desc(beneficiaryDiagnosticConversation.createdAt))
    .limit(50);
}

export async function getDiagnosticConversation(
  userId: string,
  conversationId: string,
) {
  const [conversation] = await db
    .select({
      id: beneficiaryDiagnosticConversation.id,
      type: beneficiaryDiagnosticConversation.type,
      createdAt: beneficiaryDiagnosticConversation.createdAt,
      updatedAt: beneficiaryDiagnosticConversation.updatedAt,
      messages: beneficiaryDiagnosticConversation.messages,
    })
    .from(beneficiaryDiagnosticConversation)
    .where(
      and(
        eq(beneficiaryDiagnosticConversation.id, conversationId),
        eq(beneficiaryDiagnosticConversation.userId, userId),
      ),
    )
    .limit(1);

  return conversation ?? null;
}
