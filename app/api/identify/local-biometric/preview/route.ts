import {
  compareLocalBiometricPreviewFrame,
  IdentifySyncError,
  startLocalBiometricPreview,
  stopLocalBiometricPreview,
} from "@/lib/skillwokz-identify";
import { getBeneficiaryCandidateId } from "@/lib/identify-verification-access";

const maxIdentityDocumentBytes = 8 * 1024 * 1024;
const maxFrameBytes = 2 * 1024 * 1024;
const maxRequestBytes = 10 * 1024 * 1024;
const consentVersion = "FNE_LOCAL_BIOMETRIC_PILOT_V1";
const allowedDocumentTypes = new Set([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Le prototype est disponible uniquement en développement." },
      { status: 404 },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxRequestBytes) {
    return Response.json(
      { error: "Le fichier transmis est trop volumineux." },
      { status: 413 },
    );
  }

  const candidateId = await getBeneficiaryCandidateId();
  if (candidateId instanceof Response) {
    return candidateId;
  }

  let submitted: FormData;
  try {
    submitted = await request.formData();
  } catch {
    return Response.json(
      { error: "Données d’aperçu invalides." },
      { status: 400 },
    );
  }

  const action = submitted.get("action");
  const challengeToken = submitted.get("challengeToken");
  const consentGrantedAt =
    action === "photo"
      ? submitted.get("photoConsentGrantedAt")
      : submitted.get("consentGrantedAt");
  if (
    typeof challengeToken !== "string" ||
    typeof consentGrantedAt !== "string" ||
    !isRecentConsent(consentGrantedAt)
  ) {
    return Response.json(
      { error: "Le consentement ou le défi a expiré. Recommence le parcours." },
      { status: 422 },
    );
  }

  const apiForm = new FormData();
  apiForm.set("challenge_token", challengeToken);
  apiForm.set("consent_granted_at", new Date(consentGrantedAt).toISOString());
  apiForm.set("consent_version", consentVersion);

  try {
    if (action === "start") {
      const identityDocument = submitted.get("document");
      if (
        !(identityDocument instanceof File) ||
        !allowedDocumentTypes.has(identityDocument.type) ||
        identityDocument.size === 0 ||
        identityDocument.size > maxIdentityDocumentBytes
      ) {
        return Response.json(
          { error: "Choisis une CNI JPG, PNG ou PDF de 8 Mo maximum." },
          { status: 422 },
        );
      }

      apiForm.set("document", identityDocument, identityDocument.name);
      const preview = await startLocalBiometricPreview(apiForm);
      return Response.json(preview, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (action === "frame" || action === "photo") {
      const frame = submitted.get(action === "photo" ? "photo" : "frame");
      if (
        !(frame instanceof File) ||
        !["image/jpeg", "image/png"].includes(frame.type) ||
        frame.size === 0 ||
        frame.size > maxFrameBytes
      ) {
        return Response.json(
          {
            error:
              action === "photo"
                ? "Choisis une photo JPG ou PNG de 2 Mo maximum."
                : "La capture caméra est invalide ou trop volumineuse.",
          },
          { status: 422 },
        );
      }

      apiForm.set("frame", frame, frame.name);
      const result = await compareLocalBiometricPreviewFrame(apiForm);
      return Response.json(result, {
        headers: { "Cache-Control": "no-store" },
      });
    }
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      console.error("Local biometric preview request failed.", {
        reason: error.reason,
        statusCode: error.statusCode,
      });
      return Response.json(
        {
          error:
            error.statusCode === 422
              ? action === "photo"
                ? "La photo ou le défi n’a pas pu être analysé. Réextrais le portrait et réessaie."
                : "Le visage ou la pièce est difficile à analyser. Vérifie le cadrage et recommence."
              : "Le service d’analyse en direct est indisponible.",
        },
        { status: error.statusCode ?? 503 },
      );
    }
    throw error;
  }

  return Response.json(
    { error: "Action d’aperçu non prise en charge." },
    { status: 400 },
  );
}

export async function DELETE(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { error: "Le prototype est disponible uniquement en développement." },
      { status: 404 },
    );
  }

  const candidateId = await getBeneficiaryCandidateId();
  if (candidateId instanceof Response) {
    return candidateId;
  }

  let submitted: FormData;
  try {
    submitted = await request.formData();
  } catch {
    return Response.json(
      { error: "Données de fin d’aperçu invalides." },
      { status: 400 },
    );
  }
  const challengeToken = submitted.get("challengeToken");
  if (typeof challengeToken !== "string") {
    return Response.json(
      { error: "Le défi de capture est manquant." },
      { status: 422 },
    );
  }

  const apiForm = new FormData();
  apiForm.set("challenge_token", challengeToken);
  try {
    await stopLocalBiometricPreview(apiForm);
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      console.error("Could not stop the local biometric preview.", {
        reason: error.reason,
        statusCode: error.statusCode,
      });
      return Response.json(
        { error: "Impossible de terminer proprement l’aperçu caméra." },
        { status: error.statusCode ?? 503 },
      );
    }
    throw error;
  }
}

function isRecentConsent(consentGrantedAt: string): boolean {
  const consentTimestamp = new Date(consentGrantedAt);
  return (
    !Number.isNaN(consentTimestamp.getTime()) &&
    Date.now() - consentTimestamp.getTime() <= 10 * 60 * 1000 &&
    consentTimestamp.getTime() - Date.now() <= 30 * 1000
  );
}
