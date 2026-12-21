import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { completeBeneficiaryAgentAssignment, isFneAssignmentSimulationEnabled } from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

const assignmentIdSchema = z.string().uuid();

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ assignmentId: string }> },
) {
  if (!isFneAssignmentSimulationEnabled()) {
    return Response.json({ error: "Cette simulation est désactivée." }, { status: 404 });
  }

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

  if (
    !profile?.completedAt ||
    profile.data.profileType !== "fne_agent" ||
    !isOnboardingComplete(profile.data)
  ) {
    return Response.json(
      { error: "Un profil Agent FNE de test complet est requis." },
      { status: 403 },
    );
  }

  const { assignmentId } = await params;
  const parsedId = assignmentIdSchema.safeParse(assignmentId);
  if (!parsedId.success) {
    return Response.json({ error: "Identifiant de dossier invalide." }, { status: 400 });
  }

  const completed = await completeBeneficiaryAgentAssignment(
    parsedId.data,
    session.user.id,
  );
  if (!completed) {
    return Response.json(
      { error: "Ce dossier n’est plus attribué à votre compte." },
      { status: 409 },
    );
  }

  return Response.json({ status: "completed" });
}
