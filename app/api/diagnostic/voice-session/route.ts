import { cookies } from "next/headers";

import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import { readDiagnosticSessionRequest } from "@/lib/diagnostic-request";
import { BeneficiaryCvContextError } from "@/lib/beneficiary-cv-context";
import { retrieveRelevantCvPassages } from "@/lib/cv-retrieval";
import {
  diagnosticCvConsentCookieName,
  signDiagnosticCvConsent,
} from "@/lib/diagnostic-session-cookie";
import {
  createDiagnosticCvQuery,
  createDiagnosticVoiceSession,
  SkillwokzDiagnosticError,
} from "@/lib/skillwokz-diagnostic";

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
    const session = await createDiagnosticVoiceSession(
      access.profile,
      sessionRequest.contextMessages,
      resumePassages,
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
