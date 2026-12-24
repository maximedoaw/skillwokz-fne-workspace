import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNotNull,
  or,
  sql,
} from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { isFneAssignmentSimulationEnabled } from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import {
  beneficiaryAgentAssignment,
  beneficiaryIdentityDocument,
  onboardingProfile,
  user,
} from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";

const pageSize = 20;

export async function GET(request: Request) {
  if (!isFneAssignmentSimulationEnabled()) {
    return Response.json(
      { error: "Le vivier de talents est réservé à l’environnement de développement." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const [agentProfile] = await db
    .select({
      data: onboardingProfile.data,
      completedAt: onboardingProfile.completedAt,
    })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (
    !agentProfile?.completedAt ||
    agentProfile.data.profileType !== "fne_agent" ||
    !isOnboardingComplete(agentProfile.data)
  ) {
    return Response.json(
      { error: "Un profil Agent FNE de test complet est requis." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const searchParams = new URL(request.url).searchParams;
  const rawPage = searchParams.get("page") ?? "1";
  const page = Number(rawPage);
  const query = (searchParams.get("q") ?? "").trim();

  if (!/^\d+$/u.test(rawPage) || !Number.isSafeInteger(page) || page < 1) {
    return Response.json(
      { error: "Le numéro de page doit être un entier positif." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (query.length > 100) {
    return Response.json(
      { error: "La recherche ne peut pas dépasser 100 caractères." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const baseFilters = [
    isNotNull(onboardingProfile.completedAt),
    sql`${onboardingProfile.data}->>'profileType' = 'beneficiary'`,
    eq(user.emailVerified, true),
    eq(beneficiaryAgentAssignment.status, "completed"),
    eq(beneficiaryAgentAssignment.reviewDecision, "approved"),
  ];
  const queryPattern = `%${query.replace(/[\\%_]/gu, "\\$&")}%`;
  const filters = query
    ? and(
        ...baseFilters,
        or(
          ilike(user.name, queryPattern),
          ilike(user.email, queryPattern),
          sql`concat_ws(' ', ${onboardingProfile.data}->>'firstName', ${onboardingProfile.data}->>'lastName') ilike ${queryPattern}`,
          sql`coalesce(${onboardingProfile.data}->>'targetRole', '') ilike ${queryPattern}`,
          sql`coalesce(${onboardingProfile.data}->>'customTargetRole', '') ilike ${queryPattern}`,
          sql`coalesce(${onboardingProfile.data}->>'city', '') ilike ${queryPattern}`,
          sql`coalesce(${onboardingProfile.data}->>'region', '') ilike ${queryPattern}`,
          sql`coalesce(${onboardingProfile.data}->'skills', '[]'::jsonb)::text ilike ${queryPattern}`,
        ),
      )
    : and(...baseFilters);

  try {
    const [totalResult] = await db
      .select({ total: count() })
      .from(onboardingProfile)
      .innerJoin(user, eq(onboardingProfile.userId, user.id))
      .innerJoin(
        beneficiaryAgentAssignment,
        eq(beneficiaryAgentAssignment.candidateUserId, onboardingProfile.userId),
      )
      .where(filters);
    const total = totalResult?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (page > totalPages) {
      return Response.json(
        { profiles: [], page, pageSize, total },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const profiles = await db
      .select({
        userId: user.id,
        accountName: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        profile: onboardingProfile.data,
        completedAt: onboardingProfile.completedAt,
        identityDocumentUploadedAt: beneficiaryIdentityDocument.uploadedAt,
        dossierDecisionAt: beneficiaryAgentAssignment.decidedAt,
        dossierCompletedAt: beneficiaryAgentAssignment.completedAt,
        dossierUpdatedAt: beneficiaryAgentAssignment.updatedAt,
      })
      .from(onboardingProfile)
      .innerJoin(user, eq(onboardingProfile.userId, user.id))
      .innerJoin(
        beneficiaryAgentAssignment,
        eq(beneficiaryAgentAssignment.candidateUserId, onboardingProfile.userId),
      )
      .leftJoin(
        beneficiaryIdentityDocument,
        eq(beneficiaryIdentityDocument.userId, onboardingProfile.userId),
      )
      .where(filters)
      .orderBy(
        desc(onboardingProfile.completedAt),
        asc(onboardingProfile.userId),
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return Response.json(
      {
        profiles: profiles
          .filter(
            (candidate) =>
              candidate.profile.profileType === "beneficiary" &&
              isOnboardingComplete(candidate.profile),
          )
          .map((candidate) => ({
            ...candidate,
            completedAt: candidate.completedAt?.toISOString() ?? null,
            identityDocumentUploadedAt:
              candidate.identityDocumentUploadedAt?.toISOString() ?? null,
            approvedAt: (
              candidate.dossierDecisionAt ??
              candidate.dossierCompletedAt ??
              candidate.dossierUpdatedAt
            ).toISOString(),
          })),
        page,
        pageSize,
        total,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("fne_agent_talent_pool_list_failed", error);
    return Response.json(
      { error: "Le vivier de talents n’a pas pu être chargé." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
