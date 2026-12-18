import "server-only";

type IdentifyDocumentType = "NATIONAL_ID" | "CV";
type IdentifyContentType = "application/pdf" | "image/jpeg" | "image/png";

type IdentifyDocumentInput = {
  candidateId: string;
  documentType: IdentifyDocumentType;
  fileKey: string;
  fileName: string;
  fileSize: number;
};

type IdentifyDossier = {
  id: string;
};

export type IdentifyVerificationConfig = {
  available: boolean;
  privacyPolicyUrl: string | null;
};

export type IdentifyVerificationSessionStart = {
  id: string;
  status: "AWAITING_RESULT";
  token: string;
  environment: "sandbox" | "production";
  callbackUrl: string;
  partnerId: string;
  partnerName: string;
  logoUrl: string;
  privacyPolicyUrl: string;
  themeColor: string;
};

export type IdentifyVerificationSessionStatus = {
  id: string;
  candidateId: string;
  status: "AWAITING_RESULT" | "AWAITING_HUMAN_REVIEW" | "RETRY_REQUIRED";
  providerStatus: "clear" | "attention" | "block" | "error" | null;
  reasonCode: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type LocalBiometricStatus = {
  enabled: boolean;
  environment: "development-only";
  modelsAvailable: boolean;
  reason: "disabled" | "models_missing" | "configuration" | null;
};

export type LocalBiometricChallenge = {
  token: string;
  firstDirection: "left" | "right";
  expiresAt: number;
};

export type LocalBiometricPreviewStart = {
  referenceFacePreview: string;
  expiresAt: number;
};

export type LocalBiometricPreviewFrame = {
  faceDetected: boolean;
  faceSimilarity: number | null;
  faceMatchSignal: boolean | null;
  configuredThreshold: number;
  reviewRequired: true;
  automaticDecision: false;
};

export type LocalBiometricEvaluation = {
  faceSimilarity: number;
  faceMatchSignal: boolean;
  configuredThreshold: number;
  presenceSignal:
    | "MOVEMENT_CHALLENGE_COMPLETED"
    | "MOVEMENT_CHALLENGE_INCONCLUSIVE";
  movementChallengePassed: boolean;
  reviewRequired: true;
  automaticDecision: false;
  storage: "not_persisted";
};

export class IdentifySyncError extends Error {
  constructor(
    public readonly reason: "configuration" | "unavailable" | "http",
    public readonly statusCode?: number,
  ) {
    super("SkillWokz Identify synchronization failed.");
    this.name = "IdentifySyncError";
  }
}

export async function getLocalBiometricStatus(): Promise<LocalBiometricStatus> {
  const { apiUrl, apiKey } = getApiConfig();
  return identifyRequest<LocalBiometricStatus>(
    apiUrl,
    apiKey,
    "/local-biometric/status",
    "GET",
  );
}

export async function createLocalBiometricChallenge(): Promise<LocalBiometricChallenge> {
  const { apiUrl, apiKey } = getApiConfig();
  return identifyRequest<LocalBiometricChallenge>(
    apiUrl,
    apiKey,
    "/local-biometric/challenge",
    "GET",
  );
}

export async function startLocalBiometricPreview(
  formData: FormData,
): Promise<LocalBiometricPreviewStart> {
  return localBiometricPreviewRequest<LocalBiometricPreviewStart>(
    "/preview/start",
    formData,
  );
}

export async function compareLocalBiometricPreviewFrame(
  formData: FormData,
): Promise<LocalBiometricPreviewFrame> {
  return localBiometricPreviewRequest<LocalBiometricPreviewFrame>(
    "/preview/frame",
    formData,
  );
}

export async function stopLocalBiometricPreview(
  formData: FormData,
): Promise<void> {
  const { apiUrl, apiKey } = getApiConfig();
  try {
    const response = await fetch(
      `${apiUrl}/v1/identify/local-biometric/preview/stop`,
      {
        method: "POST",
        headers: { "X-SkillWokz-Key": apiKey },
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) {
      throw new IdentifySyncError("http", response.status);
    }
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      throw error;
    }
    if (error instanceof TypeError || error instanceof DOMException) {
      throw new IdentifySyncError("unavailable");
    }
    throw error;
  }
}

async function localBiometricPreviewRequest<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const { apiUrl, apiKey } = getApiConfig();
  try {
    const response = await fetch(
      `${apiUrl}/v1/identify/local-biometric${path}`,
      {
        method: "POST",
        headers: { "X-SkillWokz-Key": apiKey },
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      },
    );
    if (!response.ok) {
      throw new IdentifySyncError("http", response.status);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      throw error;
    }
    if (error instanceof TypeError || error instanceof DOMException) {
      throw new IdentifySyncError("unavailable");
    }
    throw error;
  }
}

export async function evaluateLocalBiometricCapture(
  formData: FormData,
): Promise<LocalBiometricEvaluation> {
  const { apiUrl, apiKey } = getApiConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch(
      `${apiUrl}/v1/identify/local-biometric/evaluate`,
      {
        method: "POST",
        headers: { "X-SkillWokz-Key": apiKey },
        body: formData,
        cache: "no-store",
        signal: controller.signal,
      },
    );
    if (!response.ok) {
      throw new IdentifySyncError("http", response.status);
    }

    return (await response.json()) as LocalBiometricEvaluation;
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      throw error;
    }
    if (error instanceof TypeError || error instanceof DOMException) {
      throw new IdentifySyncError("unavailable");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getIdentifyVerificationConfig(): Promise<IdentifyVerificationConfig> {
  const { apiUrl, apiKey } = getApiConfig();
  return identifyRequest<IdentifyVerificationConfig>(
    apiUrl,
    apiKey,
    "/verification-config",
    "GET",
  );
}

export async function createIdentifyVerificationSession(
  candidateId: string,
  consentGrantedAt: string,
): Promise<IdentifyVerificationSessionStart> {
  const { apiUrl, apiKey } = getApiConfig();
  const dossier = await identifyRequest<IdentifyDossier>(
    apiUrl,
    apiKey,
    "/dossiers",
    "POST",
    { candidateId },
  );
  if (!dossier.id) {
    throw new IdentifySyncError("unavailable");
  }

  return identifyRequest<IdentifyVerificationSessionStart>(
    apiUrl,
    apiKey,
    `/dossiers/${encodeURIComponent(dossier.id)}/verification-sessions`,
    "POST",
    {
      consentGrantedAt,
      consentVersion: "FNE_IDENTIFY_BIOMETRIC_V1",
    },
    25_000,
  );
}

export async function getIdentifyVerificationSession(
  verificationId: string,
): Promise<IdentifyVerificationSessionStatus> {
  const { apiUrl, apiKey } = getApiConfig();
  return identifyRequest<IdentifyVerificationSessionStatus>(
    apiUrl,
    apiKey,
    `/verification-sessions/${encodeURIComponent(verificationId)}`,
    "GET",
  );
}

export async function syncIdentifyDocument(
  document: IdentifyDocumentInput,
): Promise<string | undefined> {
  if (process.env.NODE_ENV !== "development") {
    return undefined;
  }

  try {
    const { apiUrl, apiKey } = getApiConfig();

    const dossier = await identifyRequest<IdentifyDossier>(
      apiUrl,
      apiKey,
      "/dossiers",
      "POST",
      { candidateId: document.candidateId },
    );
    if (!dossier.id) {
      throw new IdentifySyncError("unavailable");
    }

    await identifyRequest(
      apiUrl,
      apiKey,
      `/dossiers/${encodeURIComponent(dossier.id)}/documents`,
      "PUT",
      {
        documentType: document.documentType,
        side: "SINGLE",
        storageKey: document.fileKey,
        fileName: document.fileName,
        fileSize: document.fileSize,
        contentType: getContentType(document.fileName),
      },
    );

    return undefined;
  } catch (error) {
    if (!(error instanceof IdentifySyncError)) {
      throw error;
    }

    console.error("SkillWokz Identify synchronization failed.", {
      reason: error.reason,
      statusCode: error.statusCode,
    });
    return error.reason === "configuration"
      ? "Fichier enregistré dans FNE, mais pas synchronisé : configure SKILLWOKZ_API_URL et SKILLWOKZ_API_KEY puis téléverse-le à nouveau."
      : "Fichier enregistré dans FNE, mais SkillWokz Identify ne l’a pas confirmé. Vérifie que l’API est disponible puis téléverse-le à nouveau.";
  }
}

async function identifyRequest<T>(
  apiUrl: string,
  apiKey: string,
  path: string,
  method: "GET" | "POST" | "PUT",
  body?: Record<string, string | number>,
  timeoutMs = 10_000,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${apiUrl}/v1/identify${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        "X-SkillWokz-Key": apiKey,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new IdentifySyncError("http", response.status);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof IdentifySyncError) {
      throw error;
    }
    if (error instanceof TypeError || error instanceof DOMException) {
      throw new IdentifySyncError("unavailable");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function getApiConfig() {
  const apiUrl = process.env.SKILLWOKZ_API_URL?.replace(/\/+$/, "");
  const apiKey = process.env.SKILLWOKZ_API_KEY;
  if (!apiUrl || !apiKey) {
    throw new IdentifySyncError("configuration");
  }
  return { apiUrl, apiKey };
}

function getContentType(fileName: string): IdentifyContentType {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "pdf") {
    return "application/pdf";
  }
  if (extension === "jpg" || extension === "jpeg") {
    return "image/jpeg";
  }
  if (extension === "png") {
    return "image/png";
  }
  throw new IdentifySyncError("unavailable");
}
