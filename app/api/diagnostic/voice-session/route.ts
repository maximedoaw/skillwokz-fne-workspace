import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import { readDiagnosticContextMessages } from "@/lib/diagnostic-request";
import {
  createDiagnosticVoiceSession,
  SkillwokzDiagnosticError,
} from "@/lib/skillwokz-diagnostic";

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
    const session = await createDiagnosticVoiceSession(
      access.profile,
      contextMessages,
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
