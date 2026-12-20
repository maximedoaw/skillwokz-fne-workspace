"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  MessageCircle,
  Send,
  Video,
} from "lucide-react";

import { BeneficiaryDiagnosticVoice } from "@/components/espace/beneficiary-diagnostic-voice";
import type {
  DiagnosticMessage,
  DiagnosticMode,
} from "@/components/espace/beneficiary-diagnostic-types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useDeferredDocumentUploads } from "@/components/espace/deferred-document-upload-provider";
import { workspacePaths } from "@/lib/routes";

const suggestedReplies = [
  "Je cherche mon premier emploi.",
  "Je souhaite changer de métier.",
  "J’aimerais suivre une formation.",
];

export function BeneficiaryDiagnostic({
  hasUploadedCv,
}: {
  hasUploadedCv: boolean;
}) {
  const [mode, setMode] = useState<DiagnosticMode>("text");
  const [messages, setMessages] = useState<DiagnosticMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [consentGranted, setConsentGranted] = useState(false);
  const [includeCvContext, setIncludeCvContext] = useState(false);
  const [isCvContextApplied, setIsCvContextApplied] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [hasVoiceHistory, setHasVoiceHistory] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const { isCommitting } = useDeferredDocumentUploads();

  useEffect(() => {
    let active = true;

    async function loadConversation() {
      try {
        const response = await fetch("/api/diagnostic/session", {
          cache: "no-store",
        });
        if (response.status === 404 || response.status === 410) {
          if (response.status === 410 && active) {
            setNotice(
              "La conversation précédente a expiré. Donne à nouveau ton accord pour en démarrer une autre.",
            );
          }
          return;
        }

        const session = await readResponse<DiagnosticSessionPayload>(response);
        if (active) {
          setHasStarted(true);
          setMessages(session.messages);
          setIsComplete(
            session.messages.some(
              (message) =>
                message.role === "user" &&
                message.content === "J’ai terminé le diagnostic.",
            ),
          );
        }
      } catch (caughtError) {
        if (active) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Le diagnostic n’a pas pu être chargé.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadConversation();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, mode, isSending]);

  async function sendMessage(content: string) {
    const trimmed = content.trim();
    if (!trimmed || isSending || isLoading || isComplete) {
      return;
    }

    setIsSending(true);
    setError("");
    try {
      const reply = await requestJson<DiagnosticMessage>(
        "/api/diagnostic/messages",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: trimmed }),
        },
      );
      setMessages((current) => [
        ...current,
        createLocalMessage("user", trimmed, "text"),
        reply,
      ]);
      setDraft("");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Le message n’a pas pu être envoyé.",
      );
    } finally {
      setIsSending(false);
    }
  }

  async function startDiagnostic() {
    if (!consentGranted || isLoading || isCommitting) {
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const session = await requestJson<DiagnosticSessionPayload>(
        "/api/diagnostic/session",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contextMessages: [],
            includeCv: includeCvContext,
          }),
        },
      );
      setMessages(session.messages);
      setHasStarted(true);
      setIsCvContextApplied(includeCvContext);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Le diagnostic n’a pas pu démarrer.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function changeMode(nextMode: DiagnosticMode) {
    if (isVoiceActive || isCommitting || nextMode === mode) {
      return;
    }
    setError("");
    if (nextMode === "text" && hasVoiceHistory) {
      setIsLoading(true);
      try {
        const session = await requestJson<DiagnosticSessionPayload>(
          "/api/diagnostic/session",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contextMessages: messages.map(({ role, content }) => ({
                role,
                content,
              })),
              includeCv: includeCvContext,
            }),
          },
        );
        setMessages(session.messages);
        setIsCvContextApplied(includeCvContext);
        setHasVoiceHistory(false);
      } catch (caughtError) {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Le fil de conversation n’a pas pu être repris.",
        );
        return;
      } finally {
        setIsLoading(false);
      }
    }
    setMode(nextMode);
  }

  async function applyCvContext() {
    if (!hasUploadedCv || isLoading || isVoiceActive || isCommitting) {
      return;
    }

    setIsLoading(true);
    setError("");
    setNotice("");
    try {
      const session = await requestJson<DiagnosticSessionPayload>(
        "/api/diagnostic/session",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contextMessages: messages.map(({ role, content }) => ({
              role,
              content,
            })),
            includeCv: includeCvContext,
          }),
        },
      );
      setMessages(session.messages);
      setIsCvContextApplied(includeCvContext);
      setHasVoiceHistory(false);
      setNotice(
        includeCvContext
          ? "Les données extraites de ton CV et les passages pertinents ont été ajoutés au contexte de Suzanne."
          : "Le contexte de Suzanne a été recréé sans transmettre le CV.",
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Le contexte du CV n’a pas pu être appliqué.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function completeDiagnostic() {
    if (
      isCompleting ||
      isComplete ||
      !messages.some((message) => message.role === "user")
    ) {
      return;
    }

    setIsCompleting(true);
    setError("");
    try {
      const summary = await requestJson<DiagnosticMessage>(
        "/api/diagnostic/complete",
        { method: "POST" },
      );
      setMessages((current) => [
        ...current,
        createLocalMessage("user", "J’ai terminé le diagnostic.", "text"),
        summary,
      ]);
      setIsComplete(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "La synthèse du diagnostic n’a pas pu être générée.",
      );
    } finally {
      setIsCompleting(false);
    }
  }

  function addVoiceTranscript(voiceMessages: DiagnosticMessage[]) {
    if (voiceMessages.length === 0) {
      return;
    }
    const updatedMessages = [...messages, ...voiceMessages];
    setMessages(updatedMessages);
    setHasVoiceHistory(true);
    setIsLoading(true);
    setError("");
    void requestJson<DiagnosticSessionPayload>("/api/diagnostic/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contextMessages: updatedMessages.map(({ role, content }) => ({
          role,
          content,
        })),
        includeCv: includeCvContext,
      }),
    })
      .then((session) => {
        setMessages(session.messages);
        setIsCvContextApplied(includeCvContext);
        setHasVoiceHistory(false);
      })
      .catch((caughtError: unknown) => {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "La transcription vocale n’a pas pu être sauvegardée dans la conversation.",
        );
      })
      .finally(() => setIsLoading(false));
  }

  const canComplete = messages.some((message) => message.role === "user");

  return (
    <main className="space-y-5 pb-3 sm:space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-[#087a49]">
          ÉTAPE 2 SUR 5 · DIAGNOSTIC
        </p>
        <div className="flex items-center gap-3">
          <Link
            href={workspacePaths.beneficiary}
            aria-label="Retour à mon dossier"
            className="grid size-12 shrink-0 place-items-center rounded-full border border-[#cfd8d0] bg-white text-[#17231b] hover:bg-[#f1f8f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] lg:hidden"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[#17231b] sm:text-3xl">
              Diagnostic avec Suzanne
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[#5b665e] sm:text-base">
              Un échange pour mieux comprendre ton parcours, tes compétences et
              tes objectifs. Choisis le chat ou la visio selon ta préférence.
            </p>
          </div>
        </div>
      </header>

      {hasStarted ? (
      <Card className="gap-0 overflow-hidden border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
        <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#087a49] text-sm font-semibold text-white">
                S
              </span>
              <div>
                <CardTitle className="text-base font-semibold text-[#22372a]">
                  Suzanne
                </CardTitle>
                <p className="text-xs text-[#68736b]">
                  Assistante IA · Parcours chercheur d’emploi
                </p>
              </div>
            </div>
            <span className="hidden text-xs font-medium text-[#68736b] sm:block">
              Diagnostic professionnel
            </span>
          </div>
          <div
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#e7eee8]"
            role="progressbar"
            aria-label="Progression du parcours"
            aria-valuemin={1}
            aria-valuemax={5}
            aria-valuenow={2}
          >
            <div className="h-full w-2/5 rounded-full bg-[#26b766]" />
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-4 sm:p-6">
          {hasUploadedCv ? (
            <section className="space-y-3 rounded-lg border border-[#dce2dc] bg-[#f7f7f3] p-3 sm:p-4">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-[#36443b]">
                <input
                  type="checkbox"
                  checked={includeCvContext}
                  disabled={isLoading || isVoiceActive || isCommitting}
                  onChange={(event) => {
                    setIncludeCvContext(event.currentTarget.checked);
                    setNotice("");
                  }}
                  className="mt-0.5 size-5 shrink-0 accent-[#087a49]"
                />
                <span>
                  J’autorise Suzanne à utiliser les données structurées et les
                  passages pertinents de mon CV, extraits et stockés dans mon
                  dossier FNE, pour le diagnostic. Ils seront transmis à
                  SkillWokz, sans être affichés comme messages dans la
                  conversation.
                </span>
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-[#657168]">
                  {isCvContextApplied
                    ? "Le CV a été ajouté au contexte de cette session."
                    : "Le choix sera appliqué à la prochaine session, en reprenant l’historique affiché."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void applyCvContext()}
                  disabled={
                    isLoading ||
                    isVoiceActive ||
                    isCommitting ||
                    (includeCvContext && isCvContextApplied)
                  }
                  className="min-h-10 shrink-0 border-[#b8d7c1] bg-white text-[#17643a]"
                >
                  {includeCvContext
                    ? "Appliquer le CV au contexte"
                    : "Actualiser sans mon CV"}
                </Button>
              </div>
              <p className="text-xs leading-5 text-[#657168]">
                Analyse d’abord ton CV dans Mon dossier en autorisant Google
                Gemini. Cet accord est distinct de celui qui permet ensuite à
                Suzanne d’utiliser son contenu.
              </p>
            </section>
          ) : null}
          <div
            aria-label="Mode de conversation"
            className="grid grid-cols-2 gap-2 rounded-lg bg-[#f2f6f2] p-1"
          >
            <ModeButton
              active={mode === "text"}
              disabled={isVoiceActive || isLoading || isCommitting}
              icon={<MessageCircle size={16} aria-hidden="true" />}
              label="Texte"
              onClick={() => void changeMode("text")}
            />
            <ModeButton
              active={mode === "video"}
              disabled={
                isLoading ||
                isCommitting ||
                (isVoiceActive && mode !== "video")
              }
              icon={<Video size={16} aria-hidden="true" />}
              label="Visio"
              onClick={() => void changeMode("video")}
            />
          </div>

          {notice ? (
            <p
              role="status"
              className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            >
              {notice}
            </p>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {error}
            </p>
          ) : null}

          {mode === "text" ? (
            <section
              aria-label="Conversation avec Suzanne"
              className="flex min-h-[min(64vh,36rem)] flex-col overflow-hidden rounded-xl border border-[#e2e8e3] bg-[#fbfcfa]"
            >
              <div
                className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-4"
                aria-live="polite"
                aria-relevant="additions text"
              >
                {isLoading ? (
                  <div
                    className="flex min-h-44 items-center justify-center gap-2 text-sm text-[#526258]"
                    role="status"
                  >
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    Préparation du diagnostic…
                  </div>
                ) : null}
                {!isLoading && messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#68736b]">
                    La conversation apparaîtra ici.
                  </p>
                ) : null}
                {messages.map((message) => (
                  <ChatBubble key={message.id} message={message} />
                ))}
                {isSending || isCompleting ? (
                  <div className="flex items-center gap-2 text-sm text-[#68736b]">
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    Suzanne prépare sa réponse…
                  </div>
                ) : null}
                {!isLoading && messages.length <= 1 && !isComplete ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {suggestedReplies.map((reply) => (
                      <button
                        key={reply}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendMessage(reply)}
                        className="min-h-9 rounded-full border border-[#b8d7c1] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#17643a] hover:bg-[#eff8f1] disabled:opacity-50"
                      >
                        {reply}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div ref={bottomRef} />
              </div>

              <form
                className="border-t border-[#e2e8e3] bg-white p-3 sm:p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendMessage(draft);
                }}
              >
                <div className="flex items-end gap-2">
                  <Textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void sendMessage(draft);
                      }
                    }}
                    maxLength={4000}
                    disabled={isLoading || isSending || isComplete}
                    aria-label="Ton message à Suzanne"
                    placeholder={
                      isComplete
                        ? "Diagnostic terminé"
                        : "Écris ta réponse… (Maj + Entrée pour aller à la ligne)"
                    }
                    className="min-h-11 max-h-36 resize-y border-[#dce2dc] bg-white text-sm"
                  />
                  <Button
                    type="submit"
                    size="icon-lg"
                    aria-label="Envoyer le message"
                    disabled={
                      isLoading || isSending || isComplete || !draft.trim()
                    }
                    className="size-11 bg-[#087a49] text-white hover:bg-[#06663d]"
                  >
                    {isSending ? (
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Send size={17} aria-hidden="true" />
                    )}
                  </Button>
                </div>
                <p className="mt-2 text-right text-xs text-[#879087]">
                  {draft.length}/4 000
                </p>
              </form>
            </section>
          ) : (
            <BeneficiaryDiagnosticVoice
              key={mode}
              includeCvContext={includeCvContext}
              contextMessages={messages.map(({ role, content }) => ({
                role,
                content,
              }))}
              onTranscript={addVoiceTranscript}
              onActiveChange={setIsVoiceActive}
            />
          )}

          <p className="rounded-md border border-[#e3e7df] bg-[#f7f7f3] px-3 py-2 text-xs leading-5 text-[#59645b]">
            Tes réponses sont transmises à l’API SkillWokz pour produire
            l’échange. Évite les numéros d’identité, coordonnées bancaires et
            documents personnels. La synthèse ne valide pas ton dossier et ne
            remplace pas la décision d’un agent FNE.
          </p>
          <p className="text-xs leading-5 text-[#778079]">
            La conversation est temporaire côté plateforme et peut être perdue
            si son service redémarre. Tu peux reprendre cette étape dans le même
            navigateur tant que la session reste disponible.
          </p>

          {isComplete ? (
            <div className="space-y-3 rounded-lg border border-[#b8d7c1] bg-[#eff8f1] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#17643a]">
                <CheckCircle2 size={18} aria-hidden="true" />
                Synthèse du diagnostic prête
              </p>
              <p className="text-sm leading-5 text-[#455149]">
                Relis la synthèse affichée dans la conversation. Elle reste à
                discuter avec un agent FNE et n’est pas encore enregistrée dans
                ton dossier.
              </p>
              <Link
                href={workspacePaths.beneficiaryAgentReview}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#087a49] px-4 py-2 text-sm font-semibold text-white hover:bg-[#06663d] sm:w-auto"
              >
                Continuer vers la revue FNE
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3 border-t border-[#e8ece8] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href={workspacePaths.beneficiary}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-2 text-sm font-semibold text-[#17643a] hover:bg-[#f1f8f3] sm:w-auto"
              >
                <ArrowLeft size={17} aria-hidden="true" />
                Revenir à mon dossier
              </Link>
              <Button
                type="button"
                onClick={() => void completeDiagnostic()}
                disabled={
                  !canComplete ||
                  isLoading ||
                  isSending ||
                  isCompleting ||
                  isVoiceActive ||
                  mode !== "text"
                }
                className="min-h-11 bg-[#087a49] px-5 text-sm font-semibold text-white hover:bg-[#06663d]"
              >
                {isCompleting ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    Synthèse en cours…
                  </>
                ) : (
                  "Terminer le diagnostic"
                )}
              </Button>
            </div>
          )}
          {!isComplete && mode !== "text" ? (
            <p className="text-xs text-[#68736b]">
              Reviens en mode Texte pour relire l’échange et générer la synthèse
              du diagnostic.
            </p>
          ) : null}
        </CardContent>
      </Card>
      ) : (
        <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
          <CardHeader className="px-4 pt-5 sm:px-6 sm:pt-6">
            <CardTitle className="text-lg font-semibold text-[#22372a]">
              Avant de commencer
            </CardTitle>
            <p className="text-sm leading-5 text-[#657168]">
              Le chat transmet tes réponses et les éléments utiles de ton profil
              à SkillWokz pour conduire le diagnostic.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-4 pt-2 sm:p-6 sm:pt-3">
            {notice ? (
              <p
                role="status"
                className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
              >
                {notice}
              </p>
            ) : null}
            {error ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                {error}
              </p>
            ) : null}
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-[#36443b]">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(event) => setConsentGranted(event.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-[#087a49]"
              />
              <span>
                J’accepte que mes réponses et les informations utiles de mon
                profil (situation, métier recherché, diplôme et compétences)
                soient transmises à SkillWokz pour ce diagnostic. Je comprends
                que la synthèse est indicative, n’est pas encore enregistrée
                dans mon dossier et ne vaut pas décision de la FNE.
              </span>
            </label>
            {hasUploadedCv ? (
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-[#36443b]">
                <input
                  type="checkbox"
                  checked={includeCvContext}
                  disabled={isLoading || isCommitting}
                  onChange={(event) =>
                    setIncludeCvContext(event.currentTarget.checked)
                  }
                  className="mt-0.5 size-5 shrink-0 accent-[#087a49]"
                />
                <span>
                  J’autorise l’extraction du texte de mon CV et sa transmission
                  à SkillWokz pour personnaliser le diagnostic.
                </span>
              </label>
            ) : null}
            <Button
              type="button"
              onClick={() => void startDiagnostic()}
              disabled={!consentGranted || isLoading || isCommitting}
              className="min-h-11 w-full bg-[#087a49] text-sm font-semibold text-white hover:bg-[#06663d]"
            >
              {isLoading ? (
                <>
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  Préparation…
                </>
              ) : (
                "Commencer le diagnostic"
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </main>
  );
}

function ModeButton({
  active,
  disabled,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        active
          ? "bg-white text-[#17643a] shadow-sm"
          : "text-[#657168] hover:bg-white/70 hover:text-[#17643a]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ChatBubble({ message }: { message: DiagnosticMessage }) {
  const isAssistant = message.role === "assistant";
  return (
    <div
      className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}
      data-source={message.source}
    >
      <div
        className={`max-w-[88%] rounded-2xl px-3 py-2.5 text-sm leading-5 sm:max-w-[78%] ${
          isAssistant
            ? "rounded-tl-sm border border-[#e2e8e3] bg-white text-[#334238]"
            : "rounded-tr-sm bg-[#087a49] text-white"
        }`}
      >
        <p className="mb-1 text-[11px] font-semibold opacity-75">
          {isAssistant ? "Suzanne" : "Toi"}
          {message.source === "voice" ? " · voix" : ""}
        </p>
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}

interface DiagnosticSessionPayload {
  sessionId: string;
  messages: DiagnosticMessage[];
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  return readResponse<T>(response);
}

async function readResponse<T>(response: Response): Promise<T> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Le serveur a retourné une réponse invalide.");
  }

  if (!response.ok) {
    throw new Error(readError(payload));
  }
  if (!payload || typeof payload !== "object") {
    throw new Error("Le serveur a retourné une réponse invalide.");
  }
  return payload as T;
}

function readError(payload: unknown): string {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return "La demande n’a pas pu être traitée.";
}

function createLocalMessage(
  role: DiagnosticMessage["role"],
  content: string,
  source: DiagnosticMessage["source"],
): DiagnosticMessage {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    createdAt: new Date().toISOString(),
    source,
  };
}
