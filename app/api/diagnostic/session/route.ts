import { cookies } from "next/headers";

import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  diagnosticCvConsentCookieName,
  diagnosticSessionCookieName,
  signDiagnosticCvConsent,
  signDiagnosticSession,
  verifyDiagnosticSession,
} from "@/lib/diagnostic-session-cookie";
import { readDiagnosticSessionRequest } from "@/lib/diagnostic-request";
import { BeneficiaryCvContextError } from "@/lib/beneficiary-cv-context";
import { retrieveRelevantCvPassages } from "@/lib/cv-retrieval";
import {
  createDiagnosticCvQuery,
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

  const sessionRequest = await readDiagnosticSessionRequest(request);
  if (sessionRequest instanceof Response) {
    return sessionRequest;
  }

  const cookieStore = await cookies();
  cookieStore.set(diagnosticCvConsentCookieName, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/api/diagnostic",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  try {
    const resumePassages = sessionRequest.includeCv
      ? await retrieveRelevantCvPassages(
          access.userId,
          createDiagnosticCvQuery(
            access.profile,
            sessionRequest.contextMessages,
          ),
        )
      : undefined;
    const session = await createDiagnosticSession(
      access.profile,
      sessionRequest.contextMessages,
      resumePassages,
    );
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
    if (sessionRequest.includeCv) {
      cookieStore.set(
        diagnosticCvConsentCookieName,
        signDiagnosticCvConsent(access.userId),
        {
          httpOnly: true,
          maxAge: 60 * 60 * 24,
          path: "/api/diagnostic",
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        },
      );
    }
    return Response.json(session, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof BeneficiaryCvContextError) {
      return Response.json(
        { error: error.message },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!(error instanceof SkillwokzDiagnosticError)) {
      throw error;
    }
    return Response.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
