import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import {
  isOnboardingComplete,
  validateOnboardingDraft,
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

  if (
    typeof body !== "object" ||
    body === null ||
    !("data" in body) ||
    !("complete" in body) ||
    typeof body.complete !== "boolean" ||
    !validateOnboardingDraft(body.data)
  ) {
    return Response.json({ error: "Les informations du profil sont invalides." }, { status: 400 });
  }

  if (body.complete && !isOnboardingComplete(body.data)) {
    return Response.json(
      { error: "Complète les champs obligatoires et donne ton consentement." },
      { status: 422 },
    );
  }

  const completedAt = body.complete ? new Date() : null;

  await db
    .insert(onboardingProfile)
    .values({
      userId: session.user.id,
      data: body.data,
      completedAt,
    })
    .onConflictDoUpdate({
      target: onboardingProfile.userId,
      set: {
        data: body.data,
        completedAt,
        updatedAt: new Date(),
      },
    });

  return Response.json({ data: body.data, completedAt });
}
