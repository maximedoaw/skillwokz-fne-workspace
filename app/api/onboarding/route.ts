import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import {
  isFneAssignmentSimulationEnabled,
  promoteQueuedAssignments,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import {
  specialtyForAdvisorType,
  onboardingCompletionSchema,
  onboardingStepOneSchema,
  onboardingStepTwoSchema,
  onboardingUpdateRequestSchema,
} from "@/lib/onboarding";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return Response.json({ error: "Authentification requise." }, { status: 401 });
  }

  const [profile] = await db
    .select({
      data: onboardingProfile.data,
      completedAt: onboardingProfile.completedAt,
    })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  return Response.json({ profile: profile ?? null });
}

export async function PUT(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return Response.json({ error: "Authentification requise." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsedRequest = onboardingUpdateRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return Response.json(
      {
        error:
          parsedRequest.error.issues[0]?.message ??
          "Les informations du profil sont invalides.",
      },
      { status: 400 },
    );
  }

  const { data, complete } = parsedRequest.data;
  if (data.profileType === "fne_agent") {
    const specialty = specialtyForAdvisorType(data.fneAdvisorType);
    if (specialty) data.fneAdvisorSpecialties = [...new Set([...(data.fneAdvisorSpecialties ?? []), specialty])];
  }

  if (complete && data.step !== 3) {
    return Response.json(
      { error: "Termine les étapes précédentes avant de valider ton profil." },
      { status: 422 },
    );
  }

  if (
    data.step &&
    data.step >= 2 &&
    !onboardingStepOneSchema.safeParse(data).success
  ) {
    return Response.json(
      { error: "Choisis un profil avant de poursuivre." },
      { status: 422 },
    );
  }

  const stepTwoValidation =
    data.step === 3 ? onboardingStepTwoSchema.safeParse(data) : null;
  if (stepTwoValidation && !stepTwoValidation.success) {
    return Response.json(
      {
        error:
          stepTwoValidation.error.issues[0]?.message ??
          "Complète les informations de ton profil avant de poursuivre.",
      },
      { status: 422 },
    );
  }

  const completionValidation = complete
    ? onboardingCompletionSchema.safeParse(data)
    : null;
  if (completionValidation && !completionValidation.success) {
    return Response.json(
      {
        error:
          completionValidation.error.issues[0]?.message ??
          "Complète les informations obligatoires avant de terminer.",
      },
      { status: 422 },
    );
  }

  const completedAt = complete ? new Date() : null;

  await db
    .insert(onboardingProfile)
    .values({
      userId: session.user.id,
      data,
      completedAt,
    })
    .onConflictDoUpdate({
      target: onboardingProfile.userId,
      set: {
        data,
        completedAt,
        updatedAt: new Date(),
      },
    });

  if (
    complete &&
    data.profileType === "fne_agent" &&
    data.region &&
    data.city &&
    isFneAssignmentSimulationEnabled()
  ) {
    await promoteQueuedAssignments(data.region, data.city);
  }

  return Response.json({ data, completedAt });
}
