import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { isFneAssignmentSimulationEnabled } from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";
import { opportunityScreeningSchema } from "@/lib/opportunity-screening";

const optionalHttpUrl = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((value) => value || undefined)
  .refine(
    (value) => {
      if (!value) {
        return true;
      }
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Saisis une adresse web valide en http ou https." },
  );

const commonFields = {
  title: z.string().trim().min(2).max(160),
  organizationName: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(5000),
  city: z.string().trim().min(1).max(100),
  region: z.string().trim().min(1).max(100),
  applicationUrl: optionalHttpUrl,
};

export const fneAgentOpportunitySchema = z.discriminatedUnion("type", [
  z.object({
    ...commonFields,
    type: z.literal("employment"),
    contractType: z.string().trim().max(100).optional(),
    duration: z.string().trim().max(100).optional(),
    startDate: z.iso.date().optional(),
    screening: opportunityScreeningSchema,
  }),
  z.object({
    ...commonFields,
    type: z.literal("training"),
    contractType: z.string().trim().max(100).optional(),
    duration: z.string().trim().min(1).max(100),
    startDate: z.iso.date().optional(),
  }),
]);

export async function authorizeFneOpportunityAgent() {
  if (!isFneAssignmentSimulationEnabled()) {
    return Response.json(
      {
        error:
          "La gestion du catalogue est réservée à l’environnement de développement.",
      },
      { status: 404 },
    );
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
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

  return {
    userId: session.user.id,
    city: profile.data.city ?? "",
    region: profile.data.region ?? "",
  };
}
