import { desc, eq } from "drizzle-orm";

import {
  authorizeFneOpportunityAgent,
  fneAgentOpportunitySchema,
} from "@/lib/fne-agent-opportunities";
import { db } from "@/lib/db";
import { fneAgentOpportunity } from "@/lib/db/schema";

export async function GET() {
  const access = await authorizeFneOpportunityAgent();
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
        screening: fneAgentOpportunity.screening,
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
        screening: parsed.data.type === "employment" ? parsed.data.screening : null,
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
        screening: fneAgentOpportunity.screening,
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
