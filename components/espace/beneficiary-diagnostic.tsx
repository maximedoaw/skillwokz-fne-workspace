"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  History,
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
import { BeneficiaryDiagnosticDocuments } from "@/components/espace/beneficiary-diagnostic-documents";
import type { DiagnosticCompanionState } from "@/lib/diagnostic-documents";
import { workspacePaths } from "@/lib/routes";

const suggestedReplies = [
  "Je cherche mon premier emploi.",
  "Je souhaite changer de métier.",
  "J’aimerais suivre une formation.",
];
const diagnosticFinishedMessage = "J’ai terminé le diagnostic.";

export function BeneficiaryDiagnostic({
  hasUploadedCv,
  isEntrepreneur = false,
}: {
  hasUploadedCv: boolean;
  isEntrepreneur?: boolean;
}) {
  const router = useRouter();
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
  const [shareSummaryConsent, setShareSummaryConsent] = useState(false);
  const [isSharingSummary, setIsSharingSummary] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [summaryShareStatus, setSummaryShareStatus] = useState<
    "queued" | "assigned" | "completed" | null
  >(null);
  const [summaryQueuePosition, setSummaryQueuePosition] = useState<number | null>(
    null,
  );
  const [summaryShareError, setSummaryShareError] = useState("");
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [hasVoiceHistory, setHasVoiceHistory] = useState(false);
  const [companionState, setCompanionState] =
    useState<DiagnosticCompanionState | null>(null);
  const [isPreparingDocuments, setIsPreparingDocuments] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conversationHistory, setConversationHistory] = useState<
    DiagnosticConversationSummary[]
  >([]);
  const [selectedConversation, setSelectedConversation] =
    useState<DiagnosticStoredConversation | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [isSelectedConversationLoading, setIsSelectedConversationLoading] =
    useState(false);
  const [historyError, setHistoryError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const voiceTranscriptSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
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
        } else {
          const session = await readResponse<DiagnosticSessionPayload>(response);
          if (active) {
            setHasStarted(true);
            setMessages(session.messages);
            setCompanionState(getCompanionStateFromMessages(session.messages));
            setIsComplete(
              session.messages.some(
                (message) =>
                  message.role === "user" &&
                  message.content === diagnosticFinishedMessage,
              ),
            );
          }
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

    async function loadConversationHistory() {
      try {
        const history = await requestJson<DiagnosticConversationSummary[]>(
          "/api/diagnostic/conversations",
          { method: "GET" },
        );
        if (active) {
          setConversationHistory(history);
          setHistoryError("");
        }
      } catch (caughtError) {
        if (active) {
          setHistoryError(
            caughtError instanceof Error
              ? caughtError.message
              : "L’historique des conversations n’a pas pu être chargé.",
          );
        }
      } finally {
        if (active) {
          setIsHistoryLoading(false);
        }
      }
    }

    void loadConversation();
    void loadConversationHistory();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, mode, isSending]);

  async function refreshConversationHistory() {
    try {
      const history = await requestJson<DiagnosticConversationSummary[]>(
        "/api/diagnostic/conversations",
        { method: "GET" },
      );
      setConversationHistory(history);
      setHistoryError("");
    } catch (caughtError) {
      setHistoryError(
        caughtError instanceof Error
          ? caughtError.message
          : "L’historique des conversations n’a pas pu être actualisé.",
      );
    }
  }

  function saveVoiceTranscript(
    voiceMessages: DiagnosticMessage[],
    conversationId: string,
    refreshHistory = false,
  ) {
    if (voiceMessages.length === 0) {
      return;
    }

    voiceTranscriptSaveQueueRef.current = voiceTranscriptSaveQueueRef.current
      .catch(() => undefined)
      .then(async () => {
        await requestJson<{ saved: boolean }>("/api/diagnostic/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId,
            messages: voiceMessages,
          }),
        });
        if (refreshHistory) {
          await refreshConversationHistory();
        }
      })
      .catch((caughtError: unknown) => {
        setError(
          caughtError instanceof Error
            ? `L’historique de la visio n’a pas pu être enregistré : ${caughtError.message}`
            : "L’historique de la visio n’a pas pu être enregistré.",
        );
      });
  }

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
      void refreshConversationHistory();
      if (reply.applicationDraft) {
        setCompanionState((current) => ({
          audience: current?.audience ?? "beneficiary",
          summary: reply.applicationDraft?.summary ?? current?.summary ?? "",
          suggestedActions: current?.suggestedActions ?? [],
          applicationDraft: reply.applicationDraft,
        }));
      }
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
    setCompanionState(null);
    setDocumentError("");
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
        setCompanionState(null);
        setDocumentError("");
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
    setCompanionState(null);
    setDocumentError("");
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

  async function shareDiagnosticSummary(): Promise<boolean> {
    if (!shareSummaryConsent || !isComplete || isSharingSummary) {
      return false;
    }

    setIsSharingSummary(true);
    setSummaryShareError("");
    try {
      const result = await requestJson<{
        status: "queued" | "assigned" | "completed";
        queuePosition: number | null;
      }>("/api/diagnostic/share-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareSummary: true }),
      });
      setSummaryShareStatus(result.status);
      setSummaryQueuePosition(result.queuePosition);
      return true;
    } catch (caughtError) {
      setSummaryShareError(
        caughtError instanceof Error
          ? caughtError.message
          : "La synthèse n’a pas pu être transmise.",
      );
      return false;
    } finally {
      setIsSharingSummary(false);
    }
  }

  async function continueToFollowUp() {
    if (isContinuing || isSharingSummary) {
      return;
    }

    setIsContinuing(true);
    try {
      if (shareSummaryConsent && summaryShareStatus === null) {
        const shared = await shareDiagnosticSummary();
        if (!shared) {
          return;
        }
      }
      router.push(isEntrepreneur ? workspacePaths.entrepreneurReview : workspacePaths.beneficiaryFollowUp);
    } finally {
      setIsContinuing(false);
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
        createLocalMessage("user", diagnosticFinishedMessage, "text"),
        summary,
      ]);
      setIsComplete(true);
      void refreshConversationHistory();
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

  async function prepareDocuments() {
    if (isPreparingDocuments || isLoading || isSending || isVoiceActive) {
      return;
    }

    setIsPreparingDocuments(true);
    setDocumentError("");
    try {
      const state = await requestJson<DiagnosticCompanionState>(
        "/api/diagnostic/documents",
        { method: "POST" },
      );
      setCompanionState(state);
      if (!state.applicationDraft) {
        setDocumentError(
          "Suzanne n’a pas encore pu préparer de document. Ajoute des précisions dans la conversation et réessaie.",
        );
      }
    } catch (caughtError) {
      setDocumentError(
        caughtError instanceof Error
          ? caughtError.message
          : "Les documents n’ont pas pu être préparés.",
      );
    } finally {
      setIsPreparingDocuments(false);
    }
  }

  function addVoiceTranscript(
    voiceMessages: DiagnosticMessage[],
    conversationId: string,
  ) {
    if (voiceMessages.length === 0) {
      return;
    }
    saveVoiceTranscript(voiceMessages, conversationId, true);

    const updatedMessages = [...messages, ...voiceMessages];
    setMessages(updatedMessages);
    setCompanionState(null);
    setDocumentError("");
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

  async function showConversation(conversationId: string) {
    setIsSelectedConversationLoading(true);
    setHistoryError("");
    try {
      const conversation = await requestJson<DiagnosticStoredConversation>(
        `/api/diagnostic/conversations?conversationId=${encodeURIComponent(conversationId)}`,
        { method: "GET" },
      );
      setSelectedConversation(conversation);
    } catch (caughtError) {
      setHistoryError(
        caughtError instanceof Error
          ? caughtError.message
          : "Cette conversation n’a pas pu être chargée.",
      );
    } finally {
      setIsSelectedConversationLoading(false);
    }
  }

  async function analyzeSelectedConversation() {
    if (
      !selectedConversation ||
      isLoading ||
      isSending ||
      isCompleting ||
      isVoiceActive ||
      isCommitting ||
      isPreparingDocuments
    ) {
      return;
    }

    const contextMessages = getConversationContextForAnalysis(
      selectedConversation.messages,
    );
    if (!contextMessages.some((message) => message.role === "user")) {
      setHistoryError(
        "Cette conversation ne contient aucun message utilisateur à analyser.",
      );
      return;
    }

    setHistoryError("");
    setError("");
    setIsLoading(true);
    setIsCompleting(true);
    try {
      const session = await requestJson<DiagnosticSessionPayload>(
        "/api/diagnostic/session",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contextMessages,
            includeCv: includeCvContext,
          }),
        },
      );
      setMessages(session.messages);
      setHasStarted(true);
      setIsComplete(false);
      setHasVoiceHistory(false);
      setIsCvContextApplied(includeCvContext);
      setCompanionState(getCompanionStateFromMessages(session.messages));
      setDocumentError("");
      setShareSummaryConsent(false);
      setSummaryShareStatus(null);
      setSummaryQueuePosition(null);
      setSummaryShareError("");
      setMode("text");

      const summary = await requestJson<DiagnosticMessage>(
        "/api/diagnostic/complete",
        { method: "POST" },
      );
      setMessages((current) => [
        ...current,
        createLocalMessage("user", diagnosticFinishedMessage, "text"),
        summary,
      ]);
      setIsComplete(true);
      void refreshConversationHistory();
    } catch (caughtError) {
      setHistoryError(
        caughtError instanceof Error
          ? caughtError.message
          : "Cette conversation n’a pas pu être analysée.",
      );
    } finally {
      setIsLoading(false);
      setIsCompleting(false);
    }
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
            href={isEntrepreneur ? workspacePaths.entrepreneur : workspacePaths.beneficiary}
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
              {isEntrepreneur ? "Un échange pour préciser ton projet, tes ressources et tes besoins. Choisis le chat ou la visio." : "Un échange pour mieux comprendre ton parcours, tes compétences et tes objectifs. Choisis le chat ou la visio selon ta préférence."}
            </p>
          </div>
        </div>
      </header>

      <p className="rounded-lg border border-[#b8d7c1] bg-[#eff8f1] p-4 text-sm leading-6 text-[#31513d]">
        <strong>Cette étape est facultative, mais recommandée.</strong> Le chat
        ou la visio peuvent préparer ton orientation et, selon ta situation,
        limiter le besoin d’un entretien d’orientation en agence physique. Tu
        peux passer directement à l’étape suivante.
      </p>

      <section
        aria-labelledby="diagnostic-history-title"
        className="space-y-3 rounded-lg border border-[#dce2dc] bg-white p-4 sm:p-5"
      >
        <div className="flex items-center gap-2">
          <History size={18} className="text-[#087a49]" aria-hidden="true" />
          <h2
            id="diagnostic-history-title"
            className="font-semibold text-[#22372a]"
          >
            Historique de tes échanges
          </h2>
        </div>
        {historyError ? (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {historyError}
          </p>
        ) : null}
        {isHistoryLoading ? (
          <p role="status" className="text-sm text-[#657168]">
            Chargement de l’historique…
          </p>
        ) : conversationHistory.length === 0 && !historyError ? (
          <p className="text-sm text-[#657168]">
            Tes conversations chat et visio sauvegardées apparaîtront ici.
          </p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.2fr)]">
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {conversationHistory.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    aria-pressed={selectedConversation?.id === conversation.id}
                    onClick={() => void showConversation(conversation.id)}
                    className={`min-h-14 w-full rounded-md border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                      selectedConversation?.id === conversation.id
                        ? "border-[#087a49] bg-[#eff8f1]"
                        : "border-[#e2e8e3] bg-white hover:bg-[#f7faf7]"
                    }`}
                  >
                    <span className="block text-sm font-medium text-[#26392d]">
                      {conversation.type === "chat" ? "Chat" : "Visio"} ·{" "}
                      {formatConversationDate(conversation.createdAt)}
                    </span>
                    <span className="mt-1 block text-xs text-[#657168]">
                      {conversation.messageCount} messages
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="min-h-24 rounded-md border border-[#e2e8e3] bg-[#fbfcfa] p-3">
              {isSelectedConversationLoading ? (
                <p role="status" className="text-sm text-[#657168]">
                  Chargement de la conversation…
                </p>
              ) : selectedConversation ? (
                <div className="space-y-3">
                  <div className="max-h-80 space-y-3 overflow-y-auto">
                    {selectedConversation.messages.map((message) => (
                      <ChatBubble key={message.id} message={message} />
                    ))}
                  </div>
                  <Button
                    type="button"
                    onClick={() => void analyzeSelectedConversation()}
                    disabled={
                      isLoading ||
                      isSending ||
                      isCompleting ||
                      isVoiceActive ||
                      isCommitting ||
                      isPreparingDocuments ||
                      !selectedConversation.messages.some(
                        (message) => message.role === "user",
                      )
                    }
                    className="min-h-10 w-full bg-[#087a49] text-sm font-semibold text-white hover:bg-[#06663d] sm:w-auto"
                  >
                    {isCompleting ? (
                      <>
                        <LoaderCircle
                          size={16}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        Analyse de l’échange…
                      </>
                    ) : (
                      "Analyser cet échange"
                    )}
                  </Button>
                  <p className="text-xs leading-5 text-[#657168]">
                    La transcription servira à préparer une synthèse. Son
                    partage avec un conseiller FNE demandera toujours ton
                    accord.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[#657168]">
                  Sélectionne un échange pour relire sa transcription.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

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
                  {isEntrepreneur ? "Assistante IA · Porteur de projet" : "Assistante IA · Parcours chercheur d’emploi"}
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
                Si ton CV n’a pas encore été analysé dans Mon dossier, lance son
                analyse une fois. Ici, Suzanne utilisera les données déjà
                enregistrées sans relancer l’extraction.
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
                    {(isEntrepreneur ? ["Je souhaite présenter mon projet.", "Je prépare mon activité.", "Je voudrais préciser mes besoins."] : suggestedReplies).map((reply) => (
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
              onTranscriptUpdate={saveVoiceTranscript}
              onActiveChange={setIsVoiceActive}
            />
          )}

          {canComplete ? (
            <BeneficiaryDiagnosticDocuments
              state={companionState}
              loading={isPreparingDocuments}
              error={documentError}
              disabled={
                isLoading ||
                isSending ||
                isVoiceActive ||
                isCommitting ||
                isCompleting
              }
              onPrepare={() => void prepareDocuments()}
            />
          ) : null}

          <p className="rounded-md border border-[#e3e7df] bg-[#f7f7f3] px-3 py-2 text-xs leading-5 text-[#59645b]">
            Tes réponses sont transmises à l’API SkillWokz pour produire
            l’échange. Évite les numéros d’identité, coordonnées bancaires et
            documents personnels. La synthèse ne valide pas ton dossier et ne
            remplace pas la décision d’un agent FNE.
          </p>
          <p className="text-xs leading-5 text-[#778079]">
            La transcription du chat et de la visio est conservée dans
            l’historique de ton compte. La session active chez SkillWokz peut
            toutefois expirer; l’historique reste consultable depuis cette page.
          </p>

          {isComplete ? (
            <div className="space-y-3 rounded-lg border border-[#b8d7c1] bg-[#eff8f1] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#17643a]">
                <CheckCircle2 size={18} aria-hidden="true" />
                Synthèse du diagnostic prête
              </p>
              <p className="text-sm leading-5 text-[#455149]">
                Relis la synthèse affichée dans la conversation. Elle reste à
                discuter avec un agent FNE et ne vaut pas validation de ton
                dossier.
              </p>
              {!isEntrepreneur ? (
                <>
              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-[#dce2dc] bg-white p-3 text-sm leading-5 text-[#36443b]">
                <input
                  type="checkbox"
                  checked={shareSummaryConsent}
                  disabled={
                    summaryShareStatus !== null ||
                    isSharingSummary ||
                    isContinuing
                  }
                  onChange={(event) =>
                    setShareSummaryConsent(event.currentTarget.checked)
                  }
                  className="mt-0.5 size-5 shrink-0 accent-[#087a49]"
                />
                <span>
                  J’autorise le partage de cette synthèse et des informations
                  de profil utiles (métier et localisation) avec un conseiller
                  FNE de ma zone. En cliquant ensuite sur « Continuer vers le
                  suivi du dossier », cette synthèse sera transmise. La
                  transcription complète et mon CV ne sont pas transmis à
                  l’agent.
                </span>
              </label>
              {summaryShareError ? (
                <p role="alert" className="text-sm text-red-800">
                  {summaryShareError}
                </p>
              ) : null}
              {summaryShareStatus ? (
                <p role="status" className="text-sm leading-5 text-[#17643a]">
                  {summaryShareStatus === "queued"
                    ? `Synthèse transmise. Le dossier attend qu’un conseiller de ta zone ait une place.${summaryQueuePosition ? ` Position dans la file : ${summaryQueuePosition}.` : ""}`
                    : summaryShareStatus === "completed"
                      ? "La synthèse a déjà été examinée par un conseiller."
                      : "Synthèse transmise et dossier attribué à un conseiller de ta zone."}
                </p>
              ) : null}
                </>
              ) : null}
              <Button
                type="button"
                onClick={() => void continueToFollowUp()}
                disabled={isContinuing || isSharingSummary}
                className="min-h-11 w-full bg-[#087a49] px-4 text-sm font-semibold text-white hover:bg-[#06663d] sm:w-auto"
              >
                {isContinuing ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    {shareSummaryConsent && summaryShareStatus === null
                      ? "Transmission et ouverture du suivi…"
                      : "Ouverture du suivi…"}
                  </>
                ) : (
                  <>
                    Continuer vers le suivi du dossier
                    <ArrowRight size={17} aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 border-t border-[#e8ece8] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href={isEntrepreneur ? workspacePaths.entrepreneur : workspacePaths.beneficiary}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-2 text-sm font-semibold text-[#17643a] hover:bg-[#f1f8f3] sm:w-auto"
              >
                <ArrowLeft size={17} aria-hidden="true" />
                Revenir à mon dossier
              </Link>
              <div className="flex flex-col gap-2 sm:flex-row">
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
                {!isVoiceActive ? (
                  <Link
                    href={(isEntrepreneur ? workspacePaths.entrepreneurReview : workspacePaths.beneficiaryFollowUp)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-2 text-sm font-semibold text-[#17643a] hover:bg-[#f1f8f3]"
                  >
                    Passer et suivre mon dossier
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                ) : (
                  <p className="self-center text-xs text-[#68736b]">
                    Termine l’appel avant de passer à l’étape suivante.
                  </p>
                )}
              </div>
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
              Le chat ou la visio transmet tes réponses et les éléments utiles
              de ton profil à SkillWokz. La transcription sera conservée dans
              l’historique de ton compte pour que tu puisses la relire.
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
                profil {isEntrepreneur ? "(projet, secteur et localisation)" : "(situation, métier recherché, diplôme et compétences)"}
                soient transmises à SkillWokz pour ce diagnostic. Je comprends
                que la transcription sera sauvegardée dans l’historique de mon
                compte, que la synthèse est indicative et ne vaut pas décision
                de la FNE. Elle ne sera partagée avec un agent FNE que si je le
                confirme séparément après l’entretien.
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
                  J’autorise l’utilisation et la transmission à SkillWokz des
                  données déjà extraites de mon CV pour personnaliser le
                  diagnostic.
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
            <Link
              href={(isEntrepreneur ? workspacePaths.entrepreneurReview : workspacePaths.beneficiaryFollowUp)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-2 text-sm font-semibold text-[#17643a] hover:bg-[#f1f8f3]"
            >
              Passer le diagnostic et suivre mon dossier
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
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

interface DiagnosticConversationSummary {
  id: string;
  type: "chat" | "video";
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

interface DiagnosticStoredConversation {
  id: string;
  type: "chat" | "video";
  createdAt: string;
  updatedAt: string;
  messages: DiagnosticMessage[];
}

function getConversationContextForAnalysis(
  messages: DiagnosticMessage[],
): Array<{ role: "user" | "assistant"; content: string }> {
  const finishedIndex = messages.findIndex(
    (message) =>
      message.role === "user" &&
      message.content === diagnosticFinishedMessage,
  );
  const transcript =
    finishedIndex >= 0 ? messages.slice(0, finishedIndex) : messages;
  const boundedMessages: Array<{
    role: "user" | "assistant";
    content: string;
  }> = [];
  let totalCharacters = 0;

  for (const message of transcript.slice(-100).reverse()) {
    const content = message.content.trim().slice(0, 4000);
    if (!content) {
      continue;
    }
    if (totalCharacters + content.length > 60000) {
      break;
    }
    boundedMessages.unshift({ role: message.role, content });
    totalCharacters += content.length;
  }

  return boundedMessages;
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

function formatConversationDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getCompanionStateFromMessages(
  messages: DiagnosticMessage[],
): DiagnosticCompanionState | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const applicationDraft = messages[index].applicationDraft;
    if (applicationDraft) {
      return {
        audience: "beneficiary",
        summary: applicationDraft.summary,
        suggestedActions: [],
        applicationDraft,
      };
    }
  }
  return null;
}
