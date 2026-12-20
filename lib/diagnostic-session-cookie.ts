import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export const diagnosticSessionCookieName = "fne_diagnostic_session";
export const diagnosticCvConsentCookieName = "fne_diagnostic_cv_consent";

export function signDiagnosticSession(userId: string, sessionId: string): string {
  return `${sessionId}.${createSignature(userId, sessionId)}`;
}

export function verifyDiagnosticSession(
  userId: string,
  token: string | undefined,
): string | null {
  if (!token) {
    return null;
  }
  const separator = token.lastIndexOf(".");
  if (separator <= 0) {
    return null;
  }
  const sessionId = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!/^[\da-f-]{36}$/i.test(sessionId) || !/^[\da-f]{64}$/i.test(signature)) {
    return null;
  }

  const expected = createSignature(userId, sessionId);
  const actualBytes = Buffer.from(signature, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  return timingSafeEqual(actualBytes, expectedBytes) ? sessionId : null;
}

export function signDiagnosticCvConsent(userId: string): string {
  return createHmac("sha256", getSecret())
    .update(`${userId}:cv-consent`)
    .digest("hex");
}

export function verifyDiagnosticCvConsent(
  userId: string,
  token: string | undefined,
): boolean {
  if (!token || !/^[\da-f]{64}$/i.test(token)) {
    return false;
  }
  const actualBytes = Buffer.from(token, "hex");
  const expectedBytes = Buffer.from(signDiagnosticCvConsent(userId), "hex");
  return timingSafeEqual(actualBytes, expectedBytes);
}

function createSignature(userId: string, sessionId: string): string {
  return createHmac("sha256", getSecret())
    .update(`${userId}:${sessionId}`)
    .digest("hex");
}

function getSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
  }
  return secret;
}
