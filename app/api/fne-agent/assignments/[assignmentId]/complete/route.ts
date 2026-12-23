import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import {
  isFneAssignmentSimulationEnabled,
  reviewBeneficiaryAgentAssignment,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import {
  fnePhysicalDossierDocuments,
  isFnePhysicalDossierDocumentId,
  type FnePhysicalDossierDocumentId,
} from "@/lib/fne-physical-dossier";
import { isOnboardingComplete } from "@/lib/onboarding";

const assignmentIdSchema = z.string().uuid();
const reviewSchema = z
  .object({
    decision: z.enum(["approved", "needs_documents"]),
    missingDocuments: z
      .array(
        z.custom<FnePhysicalDossierDocumentId>(
          isFnePhysicalDossierDocumentId,
        ),
      )
      .max(fnePhysicalDossierDocuments.length)
      .refine((documents) => new Set(documents).size === documents.length)
      .default([]),
    note: z.string().trim().max(1000).optional(),
  })
  .refine(
    (review) =>
      review.decision !== "needs_documents" ||
      review.missingDocuments.length > 0,
    { path: ["missingDocuments"], message: "Sélectionne les pièces manquantes." },
  )
  .refine(
    (review) =>
      review.decision !== "approved" || review.missingDocuments.length === 0,
    { path: ["missingDocuments"], message: "Retire les pièces manquantes pour valider." },
  );

export async function POST(
  request: Request,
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

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return Response.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
  }
  const parsedReview = reviewSchema.safeParse(requestBody);
  if (!parsedReview.success) {
    return Response.json(
      { error: parsedReview.error.issues[0]?.message ?? "Décision invalide." },
      { status: 400 },
    );
  }

  let reviewed: Awaited<
    ReturnType<typeof reviewBeneficiaryAgentAssignment>
  >;
  try {
    reviewed = await reviewBeneficiaryAgentAssignment(
      parsedId.data,
      session.user.id,
      parsedReview.data.decision,
      parsedReview.data.missingDocuments,
      parsedReview.data.note || null,
    );
  } catch (error) {
    console.error("Failed to save FNE assignment review.", error);
    return Response.json(
      { error: "Une erreur serveur a empêché l’enregistrement de l’action." },
      { status: 500 },
    );
  }
  if (!reviewed) {
    return Response.json(
      { error: "Ce dossier n’est plus attribué à votre compte." },
      { status: 409 },
    );
  }

  return Response.json({
    status: reviewed.status,
    decision: reviewed.reviewDecision,
    missingDocuments: reviewed.missingDocuments,
    matricule: reviewed.matricule,
  });
}
