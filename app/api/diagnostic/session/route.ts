import { cookies } from "next/headers";

import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  diagnosticSessionCookieName,
  signDiagnosticSession,
  verifyDiagnosticSession,
} from "@/lib/diagnostic-session-cookie";
import { readDiagnosticContextMessages } from "@/lib/diagnostic-request";
import {
  createDiagnosticSession,
  getDiagnosticSession,
  SkillwokzDiagnosticError,
} from "@/lib/skillwokz-diagnostic";

export async function GET() {
  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
  }

  const cookieStore = await cookies();
  const sessionId = verifyDiagnosticSession(
    access.userId,
    cookieStore.get(diagnosticSessionCookieName)?.value,
  );
  if (!sessionId) {
    return Response.json(
      { error: "Aucune conversation à reprendre." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const session = await getDiagnosticSession(sessionId);
    return Response.json(session, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!(error instanceof SkillwokzDiagnosticError)) {
      throw error;
    }
    if (error.status === 410) {
      cookieStore.set(diagnosticSessionCookieName, "", {
        httpOnly: true,
        maxAge: 0,
        path: "/api/diagnostic",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    }
    return Response.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
  }

  const contextMessages = await readDiagnosticContextMessages(request);
  if (contextMessages instanceof Response) {
    return contextMessages;
  }

  try {
    const session = await createDiagnosticSession(
      access.profile,
      contextMessages,
    );
    const cookieStore = await cookies();
    cookieStore.set(
      diagnosticSessionCookieName,
      signDiagnosticSession(access.userId, session.sessionId),
      {
        httpOnly: true,
        maxAge: 60 * 60 * 24,
        path: "/api/diagnostic",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    );
    return Response.json(session, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!(error instanceof SkillwokzDiagnosticError)) {
      throw error;
    }
    return Response.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
