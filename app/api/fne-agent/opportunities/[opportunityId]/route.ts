import { and, eq } from "drizzle-orm";

import {
  authorizeFneOpportunityAgent,
  fneAgentOpportunitySchema,
} from "@/lib/fne-agent-opportunities";
import { db } from "@/lib/db";
import { fneAgentOpportunity } from "@/lib/db/schema";

type OpportunityRouteContext = {
  params: Promise<{ opportunityId: string }>;
};

export async function PATCH(
  request: Request,
  { params }: OpportunityRouteContext,
) {
  const access = await authorizeFneOpportunityAgent();
  if (access instanceof Response) {
    return access;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = fneAgentOpportunitySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Les informations sont invalides.",
      },
      { status: 422 },
    );
  }

  const { opportunityId } = await params;
  try {
    const [opportunity] = await db
      .update(fneAgentOpportunity)
      .set({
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
        screening: parsed.data.type === "employment" ? parsed.data.screening : null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(fneAgentOpportunity.id, opportunityId),
          eq(fneAgentOpportunity.agentUserId, access.userId),
        ),
      )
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
        screening: fneAgentOpportunity.screening,
        createdAt: fneAgentOpportunity.createdAt,
      });

    if (!opportunity) {
      return Response.json(
        { error: "Cette opportunité est introuvable." },
        { status: 404 },
      );
    }

    return Response.json(
      {
        opportunity: {
          ...opportunity,
          createdAt: opportunity.createdAt.toISOString(),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("fne_agent_opportunity_update_failed", error);
    return Response.json(
      { error: "L’opportunité n’a pas pu être mise à jour." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: OpportunityRouteContext,
) {
  const access = await authorizeFneOpportunityAgent();
  if (access instanceof Response) {
    return access;
  }

  const { opportunityId } = await params;
  try {
    const [deletedOpportunity] = await db
      .delete(fneAgentOpportunity)
      .where(
        and(
          eq(fneAgentOpportunity.id, opportunityId),
          eq(fneAgentOpportunity.agentUserId, access.userId),
        ),
      )
      .returning({ id: fneAgentOpportunity.id });

    if (!deletedOpportunity) {
      return Response.json(
        { error: "Cette opportunité est introuvable." },
        { status: 404 },
      );
    }

    return Response.json(
      { success: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("fne_agent_opportunity_delete_failed", error);
    return Response.json(
      { error: "L’opportunité n’a pas pu être supprimée." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
