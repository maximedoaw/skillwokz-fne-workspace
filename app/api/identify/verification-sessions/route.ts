import {
  createIdentifyVerificationSession,
  IdentifySyncError,
} from "@/lib/skillwokz-identify";
import { getBeneficiaryCandidateId } from "@/lib/identify-verification-access";

export async function POST(request: Request) {
  const candidateId = await getBeneficiaryCandidateId();
  if (candidateId instanceof Response) {
    return candidateId;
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
    !("consentGranted" in body) ||
    body.consentGranted !== true
  ) {
    return Response.json(
      { error: "Le consentement explicite est requis." },
      { status: 422 },
    );
  }

  try {
    const consentGrantedAt = new Date().toISOString();
    const verification = await createIdentifyVerificationSession(
      candidateId,
      consentGrantedAt,
    );
    return Response.json(
      { ...verification, consentGrantedAt },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      return Response.json(
        {
          error:
            error.reason === "configuration"
              ? "Le service de vérification n’est pas configuré."
              : "Le service de vérification est momentanément indisponible.",
        },
        { status: error.statusCode ?? 503 },
      );
    }
    throw error;
  }
}
