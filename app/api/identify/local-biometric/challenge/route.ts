import {
  createLocalBiometricChallenge,
  IdentifySyncError,
} from "@/lib/skillwokz-identify";
import { getIdentityVerificationCandidateId } from "@/lib/identify-verification-access";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Le prototype est disponible uniquement en développement." },
      { status: 404 },
    );
  }

  const candidateId = await getIdentityVerificationCandidateId();
  if (candidateId instanceof Response) {
    return candidateId;
  }

  try {
    const challenge = await createLocalBiometricChallenge();
    return Response.json(challenge, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      console.error("Could not create a local biometric challenge.", {
        reason: error.reason,
        statusCode: error.statusCode,
      });
      return Response.json(
        { error: "Le prototype de vérification est indisponible." },
        { status: error.statusCode ?? 503 },
      );
    }
    throw error;
  }
}
