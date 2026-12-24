import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { isFneAssignmentSimulationEnabled } from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { fneAgentOpportunity, onboardingProfile } from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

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

const opportunitySchema = z.discriminatedUnion("type", [
  z.object({
    ...commonFields,
    type: z.literal("employment"),
    contractType: z.string().trim().max(100).optional(),
    duration: z.string().trim().max(100).optional(),
    startDate: z.iso.date().optional(),
  }),
  z.object({
    ...commonFields,
    type: z.literal("training"),
    contractType: z.string().trim().max(100).optional(),
    duration: z.string().trim().min(1).max(100),
    startDate: z.iso.date().optional(),
  }),
]);

async function authorizeAgent() {
  if (!isFneAssignmentSimulationEnabled()) {
    return Response.json(
      { error: "La gestion du catalogue est réservée à l’environnement de développement." },
      { status: 404 },
    );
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

  return {
    userId: session.user.id,
    city: profile.data.city ?? "",
    region: profile.data.region ?? "",
  };
}

export async function GET() {
  const access = await authorizeAgent();
  if (access instanceof Response) {
    return access;
  }

  try {
    const opportunities = await db
      .select({
        id: fneAgentOpportunity.id,
        type: fneAgentOpportunity.type,
        title: fneAgentOpportunity.title,
        organizationName: fneAgentOpportunity.organizationName,
        description: fneAgentOpportunity.description,
        city: fneAgentOpportunity.city,
        region: fneAgentOpportunity.region,
        contractType: fneAgentOpportunity.contractType,
        duration: fneAgentOpportunity.duration,
        startDate: fneAgentOpportunity.startDate,
        applicationUrl: fneAgentOpportunity.applicationUrl,
        createdAt: fneAgentOpportunity.createdAt,
      })
      .from(fneAgentOpportunity)
      .where(eq(fneAgentOpportunity.agentUserId, access.userId))
      .orderBy(desc(fneAgentOpportunity.createdAt))
      .limit(100);

    return Response.json({
      opportunities: opportunities.map((opportunity) => ({
        ...opportunity,
        createdAt: opportunity.createdAt.toISOString(),
      })),
      location: { city: access.city, region: access.region },
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("fne_agent_opportunities_list_failed", error);
    return Response.json(
      { error: "Le catalogue n’a pas pu être chargé." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  const access = await authorizeAgent();
  if (access instanceof Response) {
    return access;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = opportunitySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Les informations sont invalides." },
      { status: 422 },
    );
  }

  try {
    const [opportunity] = await db
      .insert(fneAgentOpportunity)
      .values({
        id: crypto.randomUUID(),
        agentUserId: access.userId,
        type: parsed.data.type,
        title: parsed.data.title,
        organizationName: parsed.data.organizationName,
        description: parsed.data.description,
        city: parsed.data.city,
        region: parsed.data.region,
        contractType: parsed.data.contractType || null,
        duration: parsed.data.duration || null,
        startDate: parsed.data.startDate || null,
        applicationUrl: parsed.data.applicationUrl || null,
      })
      .returning({
        id: fneAgentOpportunity.id,
        type: fneAgentOpportunity.type,
        title: fneAgentOpportunity.title,
        organizationName: fneAgentOpportunity.organizationName,
        description: fneAgentOpportunity.description,
        city: fneAgentOpportunity.city,
        region: fneAgentOpportunity.region,
        contractType: fneAgentOpportunity.contractType,
        duration: fneAgentOpportunity.duration,
        startDate: fneAgentOpportunity.startDate,
        applicationUrl: fneAgentOpportunity.applicationUrl,
        createdAt: fneAgentOpportunity.createdAt,
      });

    if (!opportunity) {
      throw new Error("Created opportunity was not returned.");
    }

    return Response.json({
      opportunity: {
        ...opportunity,
        createdAt: opportunity.createdAt.toISOString(),
      },
    }, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("fne_agent_opportunity_create_failed", error);
    return Response.json(
      { error: "L’offre n’a pas pu être enregistrée." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
