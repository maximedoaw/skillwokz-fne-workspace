"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { fnePhysicalDossierDocuments } from "@/lib/fne-physical-dossier";
import { notify } from "@/lib/toast-notifications";
import type {
  BeneficiaryAgentAssignment,
  BeneficiaryAgentReviewHistoryEntry,
} from "@/lib/beneficiary-agent-assignment";

type AssignmentStatus = Pick<
  BeneficiaryAgentAssignment,
  | "status"
  | "reviewDecision"
  | "reviewNote"
  | "missingDocuments"
  | "matricule"
  | "region"
  | "city"
  | "agency"
  | "queuedAt"
  | "assignedAt"
  | "decidedAt"
>;

type AssignmentStatusPayload = {
  enabled: boolean;
  assignment: (Omit<
    AssignmentStatus,
    "queuedAt" | "assignedAt" | "decidedAt" | "agency"
  > & {
    queuedAt: string;
    assignedAt: string | null;
    decidedAt: string | null;
    agency: AssignmentStatus["agency"];
  }) | null;
  reviewHistory: Array<
    Omit<BeneficiaryAgentReviewHistoryEntry, "createdAt"> & {
      createdAt: string;
    }
  >;
  queuePosition: number | null;
};

export function BeneficiaryAssignmentStatusLive({
  initialEnabled,
  initialAssignment,
  initialQueuePosition,
  initialReviewHistory,
}: {
  initialEnabled: boolean;
  initialAssignment: AssignmentStatus | null;
  initialQueuePosition: number | null;
  initialReviewHistory: BeneficiaryAgentReviewHistoryEntry[];
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [assignment, setAssignment] = useState<AssignmentStatus | null>(
    initialAssignment,
  );
  const [queuePosition, setQueuePosition] = useState(initialQueuePosition);
  const [reviewHistory, setReviewHistory] = useState(initialReviewHistory);
  const [refreshError, setRefreshError] = useState("");
  const lastReviewEventId = useRef(
    initialReviewHistory.at(-1)?.id ?? null,
  );

  useEffect(() => {
    if (!initialEnabled) return;

    let active = true;
    let pending = false;
    const refresh = async () => {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/beneficiary/assignment-status", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Status request failed.");
        }

        const result = (await response.json()) as AssignmentStatusPayload;
        if (!active) return;
        const latestReviewEvent = result.reviewHistory.at(-1);
        if (
          latestReviewEvent &&
          latestReviewEvent.id !== lastReviewEventId.current
        ) {
          lastReviewEventId.current = latestReviewEvent.id;
          if (latestReviewEvent.action === "approved") {
            notify(
              "success",
              "Ton dossier vient d’être validé par l’agent FNE.",
            );
            router.refresh();
          } else if (latestReviewEvent.action === "needs_documents") {
            notify(
              "warning",
              "L’agent FNE a demandé des pièces complémentaires pour ton dossier.",
            );
          } else {
            notify("info", "Tu as reçu un message de ton agent FNE.");
          }
        }
        setEnabled(result.enabled);
        setAssignment(
          result.assignment
            ? {
                ...result.assignment,
                queuedAt: new Date(result.assignment.queuedAt),
                assignedAt: result.assignment.assignedAt
                  ? new Date(result.assignment.assignedAt)
                  : null,
                decidedAt: result.assignment.decidedAt
                  ? new Date(result.assignment.decidedAt)
                  : null,
                agency: result.assignment.agency,
              }
            : null,
        );
        setQueuePosition(result.queuePosition);
        setReviewHistory(
          result.reviewHistory.map((event) => ({
            ...event,
            createdAt: new Date(event.createdAt),
          })),
        );
        setRefreshError("");
      } catch {
        if (active) {
          setRefreshError(
            "La dernière actualisation a échoué. Le statut affiché peut ne pas être à jour.",
          );
        }
      } finally {
        pending = false;
      }
    };

    void refresh();
    const intervalId = window.setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [initialEnabled, router]);

  return (
    <div className="space-y-3">
      <div
        role="status"
        aria-live="polite"
        className="space-y-3 rounded-md border border-[#e4e6df] bg-[#f7f7f3] p-4 text-sm leading-6 text-[#4f5c53]"
      >
        {!enabled ? (
          <p>
            <strong>Simulation désactivée hors développement.</strong> Aucun
            dossier réel n’est affecté par cette fonctionnalité.
          </p>
        ) : !assignment ? (
          <p>
            <strong>Aucun dossier transmis à un conseiller.</strong> Ton dossier
            d’onboarding apparaîtra ici après son attribution dans ta zone. Le
            diagnostic avec Suzanne reste facultatif.
          </p>
        ) : assignment.status === "queued" ? (
          <p>
            <strong>Dossier en file d’attente.</strong> Zone : {assignment.city},{" "}
            {assignment.region}
            {queuePosition ? ` · Position ${queuePosition}` : ""}. Actualisation
            automatique toutes les 5 secondes.
          </p>
        ) : assignment.reviewDecision === "approved" ? (
          <div>
            <p>
              <strong>Dossier validé par un agent FNE.</strong>
            </p>
            {assignment.matricule ? (
              <div className="mt-2">
                <p>
                  Matricule de simulation FNE :{" "}
                  <strong>{assignment.matricule}</strong>
                </p>
                <p className="mt-1 text-xs">
                  Ce numéro provisoire est unique dans l’environnement de
                  développement et ne constitue pas un matricule officiel FNE.
                </p>
              </div>
            ) : (
              <p className="mt-2">
                Aucun matricule n’est enregistré pour cette validation.
              </p>
            )}
          </div>
        ) : assignment.reviewDecision === "needs_documents" ? (
          <div>
            <p>
              <strong>Compléments nécessaires au dossier physique.</strong>{" "}
              Prépare les pièces indiquées et présente-les à ton agence FNE.
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {assignment.missingDocuments.map((documentId) => {
                const document = fnePhysicalDossierDocuments.find(
                  (item) => item.id === documentId,
                );
                return (
                  <li
                    key={documentId}
                    className="rounded-md border border-[#a8ddb8] bg-[#e7f7ec] px-3 py-1.5 font-semibold text-[#145b32]"
                  >
                    {document?.label ?? documentId}
                  </li>
                );
              })}
            </ul>
            {assignment.reviewNote ? (
              <p className="mt-3">
                <strong>Message de l’agent :</strong> {assignment.reviewNote}
              </p>
            ) : null}
          </div>
        ) : assignment.status === "completed" ? (
          <p>
            <strong>Revue de test terminée.</strong> La décision de l’agent n’est
            pas encore disponible.
          </p>
        ) : (
          <p>
            <strong>Dossier attribué à un agent.</strong> La revue est en cours.
            Actualisation automatique toutes les 5 secondes.
          </p>
        )}
        {assignment?.reviewNote &&
        assignment.reviewDecision !== "needs_documents" ? (
          <p className="rounded-md border border-[#dce2dc] bg-white p-3">
            <strong>Message de l’agent :</strong> {assignment.reviewNote}
          </p>
        ) : null}
        {refreshError ? (
          <p className="border-t border-[#e0e4dd] pt-2 text-xs text-[#8a4b05]">
            {refreshError}
          </p>
        ) : null}
      </div>

      {assignment ? (
        <section
          aria-labelledby="fne-review-history-title"
          className="rounded-md border border-[#dce2dc] bg-white p-4 sm:p-5"
        >
          <header>
            <h3
              id="fne-review-history-title"
              className="font-semibold text-[#26392d]"
            >
              Historique des signalements et messages
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#68726b]">
              Les demandes précédentes et les réponses de l’agent restent
              consultables ici.
            </p>
          </header>
          {reviewHistory.length ? (
            <ol className="mt-4 space-y-3">
              {reviewHistory.map((event) => (
                <li
                  key={event.id}
                  className="rounded-md border border-[#e4e9e4] bg-[#fbfcfa] p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <strong className="text-sm text-[#26392d]">
                      {event.action === "needs_documents"
                        ? "Pièces manquantes signalées"
                        : event.action === "approved"
                          ? "Dossier validé"
                          : "Message de l’agent"}
                    </strong>
                    <time
                      dateTime={event.createdAt.toISOString()}
                      className="text-xs text-[#68726b]"
                    >
                      {new Intl.DateTimeFormat("fr-FR", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(event.createdAt)}
                    </time>
                  </div>
                  {event.missingDocuments.length ? (
                    <ul
                      aria-label="Pièces manquantes"
                      className="mt-3 flex flex-wrap gap-2"
                    >
                      {event.missingDocuments.map((documentId) => {
                        const document = fnePhysicalDossierDocuments.find(
                          (item) => item.id === documentId,
                        );
                        return (
                          <li
                            key={documentId}
                            className="rounded-md border border-[#a8ddb8] bg-[#e7f7ec] px-3 py-1.5 text-sm font-semibold text-[#145b32]"
                          >
                            {document?.label ?? documentId}
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                  {event.note ? (
                    <p className="mt-3 whitespace-pre-wrap rounded-md border border-[#dce2dc] bg-white p-3 text-sm leading-5 text-[#3d4640]">
                      <strong>Message ou précision :</strong> {event.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 rounded-md bg-[#f7f7f3] p-3 text-sm text-[#5b665e]">
              Aucun signalement ni message de l’agent pour le moment.
            </p>
          )}
        </section>
      ) : null}

      {assignment && assignment.status !== "queued" ? (
        assignment.agency ? (
          <section className="rounded-md border border-[#dce2dc] bg-white p-3">
            <h3 className="font-semibold text-[#26392d]">
              Agence chargée de ton dossier
            </h3>
            <p className="mt-1 font-medium">{assignment.agency.name}</p>
            <p>
              {assignment.agency.address}, {assignment.agency.city},{" "}
              {assignment.agency.region}
            </p>
            <p className="mt-1">
              Téléphone :{" "}
              <a
                href={`tel:${assignment.agency.phone.replace(/[^\d+]/gu, "")}`}
                className="font-medium text-[#087a49] underline underline-offset-2"
              >
                {assignment.agency.phone}
              </a>
            </p>
            <a
              href="https://fnecm.org/agences"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-xs font-medium text-[#087a49] underline underline-offset-2"
            >
              Vérifier les coordonnées sur l’annuaire officiel du FNE
            </a>
          </section>
        ) : (
          <p className="rounded-md border border-[#f1d49e] bg-[#fff9ed] p-3 text-xs leading-5 text-[#77400f]">
            L’agence exacte n’a pas pu être confirmée à partir de l’annuaire
            FNE. Contacte ton agent avant de te déplacer.
          </p>
        )
      ) : null}
    </div>
  );
}
