import { getBeneficiaryDiagnosticProfile } from "@/lib/beneficiary-diagnostic-access";
import {
  BeneficiaryCvContextError,
  processBeneficiaryCv,
} from "@/lib/beneficiary-cv-context";

const previewLength = 2_500;

export const maxDuration = 120;

export async function POST(request: Request) {
  const access = await getBeneficiaryDiagnosticProfile();
  if (access instanceof Response) {
    return access;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Requête JSON invalide." }, { status: 400 });
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("allowAiProcessing" in body) ||
    typeof body.allowAiProcessing !== "boolean"
  ) {
    return Response.json(
      { error: "Le consentement au traitement du CV est invalide." },
      { status: 400 },
    );
  }

  try {
    const result = await processBeneficiaryCv(
      access.userId,
      body.allowAiProcessing,
    );
    return Response.json(
      {
        preview: result.text.slice(0, previewLength),
        characterCount: result.text.length,
        truncated: result.text.length > previewLength,
        extractionStatus: result.extractionStatus,
        ragIndexStatus: result.ragIndexStatus,
        warning: result.warning,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (!(error instanceof BeneficiaryCvContextError)) {
      throw error;
    }
    return Response.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
