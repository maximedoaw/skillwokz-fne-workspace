"use client";

import { useEffect, useState, type ReactNode } from "react";
import Script from "next/script";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type {
  IdentifyVerificationConfig,
  IdentifyVerificationSessionStart,
  IdentifyVerificationSessionStatus,
} from "@/lib/skillwokz-identify";

type Props = {
  config: IdentifyVerificationConfig | null;
  configUnavailable: boolean;
};

type SmileResult =
  | { status: "success"; value?: { job_id?: string } }
  | { status: "failure"; error?: { error_code?: string } }
  | { status: "cancelled" }
  | { status: "captured" };

type SmileConfig = {
  token: string;
  product: "document_verification";
  callback_url: string;
  environment: "sandbox" | "production";
  partner_details: {
    partner_id: string;
    name: string;
    logo_url: string;
    policy_url: string;
    theme_color: string;
  };
  consent_information: {
    granted: true;
    granted_at: string;
    notice_language: "fr";
    notice_privacy_policy_url: string;
  };
  partner_params: {
    identify_verification_id: string;
  };
  id_selection: { CM: ["IDENTITY_CARD"] };
  document_capture_modes: ["camera", "upload"];
  use_strict_mode: true;
  translation: { language: "fr-FR" };
  onResult: (result: SmileResult) => void;
};

declare global {
  interface Window {
    SmileIdentity?: (config: SmileConfig) => void;
  }
}

type SessionStartResponse = IdentifyVerificationSessionStart & {
  consentGrantedAt: string;
  error?: string;
};

const smileSdkUrl = "https://cdn.usesmileid.com/inline/v12/js/script.min.js";

export function IdentityVerification({
  config,
  configUnavailable,
}: Props) {
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkFailed, setSdkFailed] = useState(false);
  const [consent, setConsent] = useState(false);
  const [stage, setStage] = useState<
    "idle" | "starting" | "pending" | "review" | "retry"
  >("idle");
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (stage !== "pending" || !verificationId) {
      return;
    }

    let active = true;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const response = await fetch(
          `/api/identify/verification-sessions/${encodeURIComponent(verificationId)}`,
          { cache: "no-store" },
        );
        if (!response.ok) {
          throw new Error("Status request failed.");
        }

        const result =
          (await response.json()) as IdentifyVerificationSessionStatus;
        if (result.status === "AWAITING_HUMAN_REVIEW") {
          if (active) {
            setStage("review");
            setMessage(
              "Le résultat est reçu. Un agent de la FNE doit encore examiner le dossier avant toute décision.",
            );
          }
          return;
        }
        if (result.status === "RETRY_REQUIRED") {
          if (active) {
            setStage("retry");
            setMessage(
              "La vérification n’a pas pu aboutir. Tu peux réessayer ; aucun rejet de ton dossier n’est prononcé.",
            );
          }
          return;
        }
      } catch {
        if (active) {
          setMessage(
            "La vérification est toujours en attente. Le statut sera actualisé automatiquement.",
          );
        }
      }

      if (active) {
        timer = window.setTimeout(poll, 4000);
      }
    };

    void poll();
    return () => {
      active = false;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [stage, verificationId]);

  const available = Boolean(config?.available && config.privacyPolicyUrl);
  const canStart = available && sdkReady && consent && stage !== "starting";

  async function startVerification() {
    if (!canStart) {
      return;
    }

    setStage("starting");
    setMessage("Préparation sécurisée de la vérification…");
    setVerificationId(null);

    try {
      const response = await fetch("/api/identify/verification-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentGranted: true }),
      });
      const session = (await response.json()) as SessionStartResponse;
      if (!response.ok) {
        throw new Error(
          session.error ??
            "Le service est momentanément indisponible. Réessaie plus tard.",
        );
      }

      const smileIdentity = window.SmileIdentity;
      if (!smileIdentity) {
        throw new Error(
          "Le module de vérification ne s’est pas chargé. Recharge la page avant de réessayer.",
        );
      }

      setVerificationId(session.id);
      setMessage("Suis les instructions pour photographier ta CNI et confirmer ta présence.");
      smileIdentity({
        token: session.token,
        product: "document_verification",
        callback_url: session.callbackUrl,
        environment: session.environment,
        partner_details: {
          partner_id: session.partnerId,
          name: session.partnerName,
          logo_url: session.logoUrl,
          policy_url: session.privacyPolicyUrl,
          theme_color: session.themeColor,
        },
        consent_information: {
          granted: true,
          granted_at: session.consentGrantedAt,
          notice_language: "fr",
          notice_privacy_policy_url: session.privacyPolicyUrl,
        },
        partner_params: {
          identify_verification_id: session.id,
        },
        id_selection: { CM: ["IDENTITY_CARD"] },
        document_capture_modes: ["camera", "upload"],
        use_strict_mode: true,
        translation: { language: "fr-FR" },
        onResult: (result) => {
          if (result.status === "success") {
            setStage("pending");
            setMessage(
              "Ta demande est transmise. Nous attendons le résultat du contrôle.",
            );
          } else if (result.status === "failure") {
            setStage("idle");
            setMessage(
              result.error?.error_code === "CONSENT_DENIED"
                ? "Tu n’as pas donné ton consentement dans le parcours Smile ID."
                : "La capture n’a pas pu être envoyée. Vérifie ta connexion et réessaie.",
            );
          } else if (result.status === "cancelled") {
            setStage("idle");
            setMessage("La vérification a été interrompue. Tu peux la reprendre quand tu veux.");
          }
        },
      });
    } catch (error) {
      setStage("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Une erreur inattendue a empêché le démarrage.",
      );
    }
  }

  return (
    <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
      {available ? (
        <Script
          src={smileSdkUrl}
          strategy="afterInteractive"
          onReady={() => setSdkReady(true)}
          onError={() => setSdkFailed(true)}
        />
      ) : null}
      <CardHeader className="flex flex-row items-start gap-3 px-4 pt-5 sm:px-6 sm:pt-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#edfaf1] text-[#087a49]">
          <ShieldCheck size={21} aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <CardTitle className="text-lg font-semibold text-[#22372a]">
            Vérification d’identité et de présence
          </CardTitle>
          <p className="text-sm leading-5 text-[#657168]">
            Une capture guidée compare ta pièce d’identité à ton visage et
            vérifie que tu es bien présent·e.
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 pt-4 sm:p-6 sm:pt-4">
        <div className="rounded-md border border-[#e4e6df] bg-[#f7f7f3] p-4 text-sm leading-6 text-[#4f5c53]">
          <p>
            Le parcours Smile ID te demandera de capturer le recto et le verso
            de ta CNI, puis de réaliser un selfie avec contrôle de présence
            active. Ces images sont transmises directement à Smile ID pour le
            contrôle. La FNE reçoit le statut et le motif technique, pas les
            images de capture.
          </p>
          <p className="mt-2 font-medium">
            Un résultat automatisé ne valide ni ne rejette ton dossier : un
            agent FNE doit le revoir.
          </p>
        </div>

        {configUnavailable ? (
          <StatusMessage>
            Le service de vérification est momentanément indisponible. Réessaie
            plus tard.
          </StatusMessage>
        ) : !available ? (
          <StatusMessage>
            L’activation est en préparation. La vérification restera désactivée
            tant que les identifiants Smile ID, l’URL HTTPS publique et la
            notice de confidentialité approuvée ne seront pas configurés.
          </StatusMessage>
        ) : (
          <>
            <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#dce2dc] p-4 text-sm leading-6 text-[#36463a]">
              <Checkbox
                checked={consent}
                onCheckedChange={(checked) => setConsent(checked === true)}
                disabled={stage === "starting" || stage === "pending"}
                className="mt-1"
              />
              <span>
                J’accepte que mes images de CNI et les captures de mon visage
                soient traitées par Smile ID afin de vérifier mon identité et
                ma présence réelle. J’ai lu la{" "}
                <a
                  href={config?.privacyPolicyUrl ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#087a49] underline underline-offset-2"
                >
                  notice de confidentialité
                </a>
                .
              </span>
            </label>

            {sdkFailed ? (
              <StatusMessage>
                Le module Smile ID n’a pas pu se charger. Vérifie ta connexion,
                puis recharge la page.
              </StatusMessage>
            ) : null}

            {message ? (
              <StatusMessage
                tone={
                  stage === "review"
                    ? "success"
                    : stage === "retry"
                      ? "warning"
                      : "neutral"
                }
              >
                {stage === "starting" || stage === "pending" ? (
                  <LoaderCircle
                    className="mt-0.5 size-4 shrink-0 animate-spin"
                    aria-hidden="true"
                  />
                ) : stage === "review" ? (
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{message}</span>
              </StatusMessage>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {stage !== "review" && stage !== "pending" ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={!canStart || sdkFailed}
                  onClick={startVerification}
                  className="min-h-11 w-full rounded-md bg-[#087a49] px-5 text-sm font-semibold text-white hover:bg-[#06663d] sm:w-auto"
                >
                  <Camera aria-hidden="true" />
                  {stage === "starting"
                    ? "Préparation…"
                    : stage === "retry"
                      ? "Réessayer la vérification"
                      : "Commencer la vérification"}
                </Button>
              ) : null}
              {available && !sdkReady && !sdkFailed ? (
                <p className="text-sm text-[#657168]" role="status">
                  Chargement du module sécurisé…
                </p>
              ) : null}
              {stage === "pending" ? (
                <p className="text-sm text-[#657168]" role="status">
                  Le résultat est traité de façon asynchrone.
                </p>
              ) : null}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function StatusMessage({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning";
}) {
  const toneClass =
    tone === "success"
      ? "border-[#b8dec5] bg-[#f0f8f2] text-[#285c39]"
      : tone === "warning"
        ? "border-[#ead7a6] bg-[#fff9e8] text-[#6b5422]"
        : "border-[#e4e6df] bg-[#f7f7f3] text-[#4f5c53]";

  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-md border p-3 text-sm leading-5 ${toneClass}`}
    >
      {children}
    </div>
  );
}
