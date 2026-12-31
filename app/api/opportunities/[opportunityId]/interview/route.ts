import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { fneAgentOpportunity, fneAgentOpportunityApplication, opportunityVideoAttempt } from "@/lib/db/schema";
import { opportunityScreeningSchema } from "@/lib/opportunity-screening";
import { createOpportunityInterviewSession, createOpportunityVoiceSession, generateOpportunityInterviewReport, sendDiagnosticMessage, SkillwokzDiagnosticError } from "@/lib/skillwokz-diagnostic";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("message"), content: z.string().trim().min(1).max(4000) }),
  z.object({ action: z.literal("finish") }),
  z.object({ action: z.literal("voice-start") }),
  z.object({ action: z.literal("voice-save"), attemptId: z.string().min(1), messages: z.array(z.object({
    role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000),
  })).min(1).max(100) }),
]);

export async function POST(request: Request, { params }: { params: Promise<{ opportunityId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Connexion requise." }, { status: 401 });
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Message invalide." }, { status: 400 });
  const { opportunityId } = await params;
  const [record] = await db.select({
    applicationId: fneAgentOpportunityApplication.id,
    interview: fneAgentOpportunityApplication.screeningInterview,
    title: fneAgentOpportunity.title,
    description: fneAgentOpportunity.description,
    type: fneAgentOpportunity.type,
    screening: fneAgentOpportunity.screening,
  }).from(fneAgentOpportunityApplication)
    .innerJoin(fneAgentOpportunity, eq(fneAgentOpportunityApplication.opportunityId, fneAgentOpportunity.id))
    .where(and(eq(fneAgentOpportunityApplication.opportunityId, opportunityId), eq(fneAgentOpportunityApplication.candidateUserId, session.user.id))).limit(1);
  const screening = opportunityScreeningSchema.safeParse(record?.screening);
  if (!record || record.type !== "employment" || !screening.success || !screening.data.enabled) {
    return Response.json({ error: "Entretien indisponible pour cette candidature." }, { status: 404 });
  }
  try {
    let interview = record.interview;
    const config = screening.data;
    if (interview?.status === "in_progress" && config.mode === "chat" && interview.startedAt &&
      Date.now() >= new Date(interview.startedAt).getTime() + config.chatDurationMinutes * 60_000) {
      interview = { ...interview, status: "completed" };
    }
    let attempt: { id: string; attemptNumber: number } | undefined;
    if (!interview) {
      if (parsed.data.action !== "start") return Response.json({ error: "Commence d’abord l’entretien." }, { status: 409 });
      const created = await createOpportunityInterviewSession({
        firstName: session.user.name.split(" ")[0] || "",
        title: record.title,
        description: record.description,
        screening: screening.data,
      });
      interview = {
        sessionId: created.sessionId,
        startedAt: new Date().toISOString(),
        messages: created.messages.map(({ role, content }) => ({ role, content })),
        status: "in_progress",
      };
    } else if (interview.status !== "completed" && parsed.data.action === "voice-start") {
      if (config.mode !== "video") return Response.json({ error: "Le mode vidéo est désactivé." }, { status: 409 });
      const [last] = await db.select({ attemptNumber: opportunityVideoAttempt.attemptNumber })
        .from(opportunityVideoAttempt).where(eq(opportunityVideoAttempt.applicationId, record.applicationId))
        .orderBy(desc(opportunityVideoAttempt.attemptNumber)).limit(1);
      const attemptNumber = (last?.attemptNumber ?? 0) + 1;
      if (attemptNumber > config.videoMaxAttempts) return Response.json({ error: "Nombre maximal de tentatives atteint." }, { status: 409 });
      const voice = await createOpportunityVoiceSession({
        title: record.title, description: record.description, screening: screening.data,
        messages: interview.messages.slice(-50),
      });
      attempt = { id: crypto.randomUUID(), attemptNumber };
      const inserted = await db.insert(opportunityVideoAttempt).values({
        ...attempt, applicationId: record.applicationId,
      }).onConflictDoNothing().returning({ id: opportunityVideoAttempt.id });
      if (!inserted.length) return Response.json({ error: "Tentative déjà démarrée. Réessaie." }, { status: 409 });
      return Response.json({ ...voice, attemptId: attempt.id, remainingAttempts: config.videoMaxAttempts - attemptNumber }, { headers: { "Cache-Control": "no-store" } });
    } else if (interview.status !== "completed" && parsed.data.action === "voice-save") {
      if (config.mode !== "video") return Response.json({ error: "Mode indisponible." }, { status: 409 });
      const [started] = await db.select({ id: opportunityVideoAttempt.id }).from(opportunityVideoAttempt)
        .where(and(eq(opportunityVideoAttempt.id, parsed.data.attemptId), eq(opportunityVideoAttempt.applicationId, record.applicationId), eq(opportunityVideoAttempt.status, "started"))).limit(1);
      if (!started) return Response.json({ error: "Tentative indisponible." }, { status: 409 });
      const messages = [...interview.messages, ...parsed.data.messages];
      const resumed = await createOpportunityInterviewSession({
        firstName: session.user.name.split(" ")[0] || "",
        title: record.title, description: record.description, screening: screening.data,
        messages: messages.slice(-100),
      });
      interview = { ...interview, sessionId: resumed.sessionId, messages };
      await db.update(opportunityVideoAttempt).set({ status: "saved" }).where(eq(opportunityVideoAttempt.id, started.id));
    } else if (interview.status !== "completed" && parsed.data.action === "message") {
      if (config.mode !== "chat") return Response.json({ error: "Utilise le mode vidéo." }, { status: 409 });
      const reply = await sendDiagnosticMessage(interview.sessionId, parsed.data.content);
      const completed = reply.content.includes("[ENTRETIEN_TERMINE]");
      interview = {
        ...interview,
        messages: [...interview.messages, { role: "user", content: parsed.data.content }, { role: "assistant", content: reply.content.replace("[ENTRETIEN_TERMINE]", "").trim() }],
        status: completed ? "completed" : "in_progress",
      };
    } else if (interview.status !== "completed" && parsed.data.action === "finish") {
      if (config.mode === "video") {
        const [saved] = await db.select({ id: opportunityVideoAttempt.id }).from(opportunityVideoAttempt)
          .where(and(eq(opportunityVideoAttempt.applicationId, record.applicationId), eq(opportunityVideoAttempt.status, "saved"))).limit(1);
        if (!saved) return Response.json({ error: "Enregistre une transcription avant de terminer." }, { status: 409 });
      }
      interview = { ...interview, status: "completed" };
    }
    if (interview.status === "completed" && !interview.report && interview.messages.some((message) => message.role === "user")) {
      try {
        interview = { ...interview, report: await generateOpportunityInterviewReport({
          title: record.title, screening: config, messages: interview.messages,
        }) };
      } catch (error) {
        console.error("opportunity_interview_report_failed", error);
      }
    }
    await db.update(fneAgentOpportunityApplication).set({ screeningInterview: interview })
      .where(eq(fneAgentOpportunityApplication.id, record.applicationId));
    const [lastAttempt] = config.mode === "video" ? await db.select({ number: opportunityVideoAttempt.attemptNumber })
      .from(opportunityVideoAttempt).where(eq(opportunityVideoAttempt.applicationId, record.applicationId))
      .orderBy(desc(opportunityVideoAttempt.attemptNumber)).limit(1) : [];
    return Response.json({
      messages: interview.messages, status: interview.status, mode: config.mode,
      deadline: config.mode === "chat" && interview.startedAt ? new Date(new Date(interview.startedAt).getTime() + config.chatDurationMinutes * 60_000).toISOString() : null,
      remainingAttempts: Math.max(0, config.videoMaxAttempts - (lastAttempt?.number ?? 0)),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const status = error instanceof SkillwokzDiagnosticError ? error.status : 503;
    return Response.json({ error: "Suzanne est momentanément indisponible. Réessaie plus tard." }, { status: status >= 500 ? status : 503 });
  }
}
