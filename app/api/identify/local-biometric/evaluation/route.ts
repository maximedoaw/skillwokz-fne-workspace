import {
  evaluateLocalBiometricCapture,
  IdentifySyncError,
} from "@/lib/skillwokz-identify";
import { getIdentityVerificationCandidateId } from "@/lib/identify-verification-access";

const maxRequestBytes = 16 * 1024 * 1024;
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
    return Response.json({ error: "Les fichiers sont trop volumineux." }, { status: 413 });
  }

  const candidateId = await getIdentityVerificationCandidateId();
  if (candidateId instanceof Response) {
    return candidateId;
  }

  let submitted: FormData;
  try {
    submitted = await request.formData();
  } catch {
    return Response.json({ error: "Formulaire de capture invalide." }, { status: 400 });
  }

  const document = submitted.get("document");
  const centerFrame = submitted.get("centerFrame");
  const leftFrame = submitted.get("leftFrame");
  const rightFrame = submitted.get("rightFrame");
  const challengeToken = submitted.get("challengeToken");
  const firstDirection = submitted.get("firstDirection");
  const consentGrantedAt = submitted.get("consentGrantedAt");

  if (
    !(document instanceof File) ||
    !(centerFrame instanceof File) ||
    !(leftFrame instanceof File) ||
    !(rightFrame instanceof File) ||
    !allowedDocumentTypes.has(document.type) ||
    ![centerFrame, leftFrame, rightFrame].every(
      (frame) => frame.type === "image/jpeg" || frame.type === "image/png",
    ) ||
    typeof challengeToken !== "string" ||
    (firstDirection !== "left" && firstDirection !== "right") ||
    typeof consentGrantedAt !== "string"
  ) {
    return Response.json(
      { error: "La CNI, les trois captures ou le défi sont manquants." },
      { status: 422 },
    );
  }

  const consentTimestamp = new Date(consentGrantedAt);
  if (
    Number.isNaN(consentTimestamp.getTime()) ||
    Date.now() - consentTimestamp.getTime() > 10 * 60 * 1000 ||
    consentTimestamp.getTime() - Date.now() > 30 * 1000
  ) {
    return Response.json(
      { error: "Le consentement est expiré. Recommence le parcours." },
      { status: 422 },
    );
  }

  const apiForm = new FormData();
  apiForm.set("document", document, document.name);
  apiForm.set("center_frame", centerFrame, centerFrame.name);
  apiForm.set("left_frame", leftFrame, leftFrame.name);
  apiForm.set("right_frame", rightFrame, rightFrame.name);
  apiForm.set("challenge_token", challengeToken);
  apiForm.set("first_direction", firstDirection);
  apiForm.set("consent_granted_at", consentTimestamp.toISOString());
  apiForm.set("consent_version", "FNE_LOCAL_BIOMETRIC_PILOT_V1");

  try {
    const result = await evaluateLocalBiometricCapture(apiForm);
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      console.error("Local biometric evaluation request failed.", {
        reason: error.reason,
        statusCode: error.statusCode,
      });
      const errorMessage =
        error.statusCode === 422
          ? "Une capture est inexploitable. Recommence avec un visage net, seul dans le cadre."
          : error.statusCode === 503
            ? "Les modèles open source ne sont pas installés ou le prototype est désactivé."
            : "Le service local de vérification est indisponible.";
      return Response.json(
        { error: errorMessage },
        { status: error.statusCode ?? 503 },
      );
    }
    throw error;
  }
}
