import {
  getIdentifyVerificationSession,
  IdentifySyncError,
} from "@/lib/skillwokz-identify";
import { getBeneficiaryCandidateId } from "@/lib/identify-verification-access";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ verificationId: string }> },
) {
  const candidateId = await getBeneficiaryCandidateId();
  if (candidateId instanceof Response) {
    return candidateId;
  }

  const { verificationId } = await params;
  try {
    const verification =
      await getIdentifyVerificationSession(verificationId);
    if (verification.candidateId !== candidateId) {
      return Response.json(
        { error: "Session de vérification introuvable." },
        { status: 404 },
      );
    }
    return Response.json(verification);
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      return Response.json(
        { error: "Le statut de vérification est momentanément indisponible." },
        { status: error.statusCode ?? 503 },
      );
    }
    throw error;
  }
}
