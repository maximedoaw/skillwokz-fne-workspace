"use client";

import { useEffect, useState } from "react";

import { fnePhysicalDossierDocuments } from "@/lib/fne-physical-dossier";
import type { BeneficiaryAgentAssignment } from "@/lib/beneficiary-agent-assignment";

type AssignmentStatus = Pick<
  BeneficiaryAgentAssignment,
  | "status"
  | "reviewDecision"
  | "reviewNote"
  | "missingDocuments"
  | "matricule"
  | "region"
  | "city"
  | "queuedAt"
  | "assignedAt"
  | "decidedAt"
>;

type AssignmentStatusPayload = {
  enabled: boolean;
  assignment: (Omit<
    AssignmentStatus,
    "queuedAt" | "assignedAt" | "decidedAt"
  > & {
    queuedAt: string;
    assignedAt: string | null;
    decidedAt: string | null;
  }) | null;
  queuePosition: number | null;
};

export function BeneficiaryAssignmentStatusLive({
  initialEnabled,
  initialAssignment,
  initialQueuePosition,
}: {
  initialEnabled: boolean;
  initialAssignment: AssignmentStatus | null;
  initialQueuePosition: number | null;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [assignment, setAssignment] = useState<AssignmentStatus | null>(
    initialAssignment,
  );
  const [queuePosition, setQueuePosition] = useState(initialQueuePosition);
  const [refreshError, setRefreshError] = useState("");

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
              }
            : null,
        );
        setQueuePosition(result.queuePosition);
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
  }, [initialEnabled]);

  return (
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
          <strong>Aucun dossier transmis à un conseiller.</strong> La demande
          apparaîtra ici après l’étape de validation et l’attribution dans ta
          zone.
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
            <strong>Dossier validé par un agent FNE.</strong> Zone :{" "}
            {assignment.city}, {assignment.region}.
          </p>
          {assignment.matricule ? (
            <p className="mt-2">
              Matricule FNE : <strong>{assignment.matricule}</strong>
            </p>
          ) : (
            <p className="mt-2">
              Le matricule n’a pas encore été attribué dans cette version :
              la nomenclature officielle FNE doit être confirmée.
            </p>
          )}
        </div>
      ) : assignment.reviewDecision === "needs_documents" ? (
        <div>
          <p>
            <strong>Compléments nécessaires au dossier physique.</strong>{" "}
            Prépare les pièces indiquées et présente-les à ton agence FNE.
          </p>
          {assignment.reviewNote ? (
            <p className="mt-2">{assignment.reviewNote}</p>
          ) : null}
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {assignment.missingDocuments.map((documentId) => {
              const document = fnePhysicalDossierDocuments.find(
                (item) => item.id === documentId,
              );
              return document ? (
                <li key={documentId}>{document.label}</li>
              ) : null;
            })}
          </ul>
        </div>
      ) : assignment.status === "completed" ? (
        <p>
          <strong>Revue de test terminée.</strong> La décision de l’agent n’est
          pas encore disponible.
        </p>
      ) : (
        <p>
          <strong>Dossier attribué à un agent.</strong> La revue est en cours à{" "}
          {assignment.city}, {assignment.region}. Actualisation automatique
          toutes les 5 secondes.
        </p>
      )}
      {refreshError ? (
        <p className="border-t border-[#e0e4dd] pt-2 text-xs text-[#8a4b05]">
          {refreshError}
        </p>
      ) : null}
    </div>
  );
}
