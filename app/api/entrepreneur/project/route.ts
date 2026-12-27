import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { fneAgencyDirectory, fneRegions, isOnboardingComplete } from "@/lib/onboarding";

const projectUpdateSchema = z
  .object({
    region: z.enum(fneRegions).optional(),
    city: z.string().trim().max(100).optional(),
    projectName: z.string().trim().max(160).optional(),
    projectProblem: z.string().trim().max(1000).optional(),
    projectCustomers: z.string().trim().max(1000).optional(),
    projectDescription: z.string().trim().max(2000).optional(),
    entrepreneurCurrentStep: z
      .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
      .optional(),
    entrepreneurDiagnosticSummary: z.string().trim().max(5000).optional(),
    entrepreneurDiagnosticValidated: z.boolean().optional(),
    entrepreneurReviewStatus: z
      .enum(["draft", "requested", "reviewed"])
      .optional(),
    entrepreneurOrientation: z
      .array(z.enum(["CIIEJ", "MICROPAR", "PADER", "Autre dispositif"]))
      .max(4)
      .optional(),
    entrepreneurActivityStatus: z
      .enum(["not_started", "active", "growing", "paused"])
      .optional(),
    entrepreneurPlanMilestones: z
      .array(
        z
          .object({
            id: z.string().trim().min(1).max(80),
            title: z.string().trim().min(2).max(160),
            dueDate: z.string().trim().max(10).optional(),
            status: z.enum(["pending", "in_progress", "done"]),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    entrepreneurFollowUpNotes: z.string().trim().max(5000).optional(),
  })
  .strict();

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const [profile] = await db
    .select({ data: onboardingProfile.data, completedAt: onboardingProfile.completedAt })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (
    !profile?.completedAt ||
    profile.data.profileType !== "entrepreneur" ||
    !isOnboardingComplete(profile.data)
  ) {
    return Response.json(
      { error: "Un profil porteur de projet complet est requis." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    { project: profile.data },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Requête JSON invalide." },
      { status: 400 },
    );
  }

  const parsed = projectUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Les informations du projet sont invalides.",
      },
      { status: 422 },
    );
  }

  const [profile] = await db
    .select({ data: onboardingProfile.data, completedAt: onboardingProfile.completedAt })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (
    !profile?.completedAt ||
    profile.data.profileType !== "entrepreneur" ||
    !isOnboardingComplete(profile.data)
  ) {
    return Response.json(
      { error: "Un profil porteur de projet complet est requis." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const updatedData = {
    ...profile.data,
    ...parsed.data,
  };

  if ((parsed.data.region !== undefined || parsed.data.city !== undefined) &&
      !fneAgencyDirectory.some((agency) => agency.region === updatedData.region && agency.city === updatedData.city)) {
    return Response.json({ error: "Choisis une ville et une région desservies par le FNE." }, { status: 422 });
  }

  await db
    .update(onboardingProfile)
    .set({ data: updatedData, updatedAt: new Date() })
    .where(eq(onboardingProfile.userId, session.user.id));

  return Response.json(
    { project: updatedData },
    { headers: { "Cache-Control": "no-store" } },
  );
}
