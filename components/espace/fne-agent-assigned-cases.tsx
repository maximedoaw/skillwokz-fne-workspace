"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FNE_ACTIVE_CASE_LIMIT } from "@/lib/fne-agent-assignment-constants";
import { FneTransferRequest } from "@/components/espace/fne-transfer-request";
import {
  fnePhysicalDossierDocuments,
  type FnePhysicalDossierDocumentId,
} from "@/lib/fne-physical-dossier";
import { notify } from "@/lib/toast-notifications";

type BeneficiaryAssignmentProfile = {
  profileType?: "beneficiary" | "entrepreneur";
  projectSector?: string | null;
  projectDescription?: string | null;
  projectProblem?: string | null;
  projectCustomers?: string | null;
  situation: string | null;
  goal: string | null;
  diploma: string | null;
  targetRole: string;
  skills: string[];
  focusAreas: string[];
};

export type FneAgentAssignedCase = {
  id: string;
  candidateName: string;
  targetRole: string;
  city: string;
  region: string;
  assignmentStatus: "queued" | "assigned" | "completed";
  assignedAt: string;
  decidedAt: string | null;
  reviewDecision: "approved" | "needs_documents" | null;
  reviewNote: string | null;
  missingDocuments: string[];
  matricule: string | null;
  diagnosticSummary: string | null;
  beneficiaryProfile: BeneficiaryAssignmentProfile;
};

export function FneAgentAssignedCases({
  enabled,
  cases,
  activeCount,
  queuedCount,
  view = "dossiers",
}: {
  enabled: boolean;
  cases: FneAgentAssignedCase[];
  activeCount: number;
  queuedCount: number;
  view?: "validation" | "dossiers";
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<{
    assignmentId: string;
    decision: "approved" | "needs_documents";
  } | null>(null);

  if (!enabled) {
    return (
      <div className="space-y-5">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {view === "validation" ? "Valider les dossiers" : "Mes dossiers"}
          </h1>
        </header>
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-6 text-sm leading-6 text-[#626b64]">
            L’affectation simulée est disponible uniquement en environnement de
            développement.
          </CardContent>
        </Card>
      </div>
    );
  }

  async function submitReview(
    assignmentId: string,
    decision: "approved" | "needs_documents",
    missingDocuments: FnePhysicalDossierDocumentId[],
    note: string,
  ): Promise<boolean> {
    setPendingAction({ assignmentId, decision });

    try {
      const response = await fetch(
        `/api/fne-agent/assignments/${assignmentId}/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, missingDocuments, note }),
        },
      );
      let result: { error?: string };
      try {
        result = (await response.json()) as { error?: string };
      } catch {
        notify(
          "error",
          "Le serveur n’a pas renvoyé de réponse exploitable. Vérifie l’état du dossier avant de réessayer.",
        );
        return false;
      }
      if (!response.ok) {
        notify(
          "error",
          result.error ?? "Impossible d’enregistrer cette action.",
        );
        return false;
      }

      notify(
        "success",
        decision === "approved"
          ? "Le dossier a été validé."
          : "La demande de pièces a été transmise au bénéficiaire.",
      );
      router.refresh();
      return true;
    } catch {
      notify(
        "error",
        "Une erreur réseau a empêché l’enregistrement. Réessaie.",
      );
      return false;
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-[#087a49]">
          ATTRIBUTION EN DÉVELOPPEMENT
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {view === "validation" ? "Valider les dossiers" : "Mes dossiers"}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[#5b625e]">
          Simulation locale avec des comptes et des profils de test. L’affectation
          exige une région et une ville identiques; chaque agent peut avoir au
          plus {FNE_ACTIVE_CASE_LIMIT} revues actives. Les dossiers en attente
          sont attribués dans l’ordre d’arrivée.
        </p>
      </header>

      {view === "validation" ? (
        <ValidatedCasesSummary cases={cases} />
      ) : null}

      <section
        aria-label="Capacité de traitement"
        className="grid gap-3 sm:grid-cols-2"
      >
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-4">
            <p className="text-sm text-[#626b64]">Dossiers actifs</p>
            <p className="mt-1 text-3xl font-semibold">
              {activeCount} / {FNE_ACTIVE_CASE_LIMIT}
            </p>
          </CardContent>
        </Card>
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-4">
            <p className="text-sm text-[#626b64]">
              En attente dans votre zone
            </p>
            <p className="mt-1 text-3xl font-semibold">{queuedCount}</p>
          </CardContent>
        </Card>
      </section>

      {cases.length ? (
        <ul className="space-y-3">
          {cases.map((item) => (
            <li key={item.id}>
              <Card
                id={item.id}
                className="scroll-mt-6 border border-[#d3d8df] bg-white shadow-none"
              >
                <CardHeader className="gap-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="text-base">
                      {item.candidateName}
                    </CardTitle>
                    <AssignmentStatus
                      status={item.assignmentStatus}
                      reviewDecision={item.reviewDecision}
                    />
                  </div>
                  <p className="text-sm text-[#626b64]">
                    {item.targetRole} · {item.city}, {item.region}
                  </p>
                  <p className="text-xs text-[#737a75]">
                    Attribué le{" "}
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                    }).format(new Date(item.assignedAt))}
                  </p>
                </CardHeader>
                <CardContent>
                  {(item.assignmentStatus === "assigned" || item.reviewDecision === "needs_documents") ? (
                    <div className="mb-4"><FneTransferRequest assignmentId={item.id} /></div>
                  ) : null}
                  {item.diagnosticSummary ? (
                    <section className="mb-4 rounded-md bg-[#f5f4f1] p-4">
                      <h2 className="text-sm font-semibold text-[#26392d]">
                        Analyse d’orientation de Suzanne
                      </h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#455149]">
                        {item.diagnosticSummary}
                      </p>
                      <p className="mt-3 text-xs leading-5 text-[#68726b]">
                        Analyse indicative partagée avec l’accord du
                        bénéficiaire; elle ne constitue pas une décision FNE.
                      </p>
                    </section>
                  ) : (
                    <section className="mb-4 rounded-md bg-[#f5f4f1] p-4">
                      <h2 className="text-sm font-semibold text-[#26392d]">
                        Dossier sans analyse Suzanne partagée
                      </h2>
                      <p className="mt-1 text-sm leading-5 text-[#626b64]">
                        Le dossier reprend les informations d’onboarding,
                        déclaratives. Aucune analyse d’entretien n’a été
                        transmise à l’agent.
                      </p>
                    </section>
                  )}
                  <section className="mb-4 space-y-3 rounded-md border border-[#e5e7e5] bg-white p-4">
                    <h2 className="text-sm font-semibold text-[#26392d]">
                      Informations du dossier candidat
                    </h2>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      {item.beneficiaryProfile.profileType === "entrepreneur" ? (
                        <>
                          <ProfileDetail label="Projet" value={item.beneficiaryProfile.targetRole} />
                          <ProfileDetail label="Secteur" value={item.beneficiaryProfile.projectSector ?? null} />
                          <ProfileDetail label="Besoin traité" value={item.beneficiaryProfile.projectProblem ?? null} />
                          <ProfileDetail label="Clients visés" value={item.beneficiaryProfile.projectCustomers ?? null} />
                          <ProfileDetail label="Description" value={item.beneficiaryProfile.projectDescription ?? null} />
                          <ProfileDetail label="Accompagnement souhaité" value={item.beneficiaryProfile.focusAreas.join(", ")} />
                        </>
                      ) : (
                        <>
                      <ProfileDetail
                        label="Situation"
                        value={formatSituation(item.beneficiaryProfile.situation)}
                      />
                      <ProfileDetail
                        label="Objectif professionnel"
                        value={item.beneficiaryProfile.goal}
                      />
                      <ProfileDetail
                        label="Métier recherché"
                        value={item.beneficiaryProfile.targetRole}
                      />
                      <ProfileDetail
                        label="Diplôme déclaré"
                        value={item.beneficiaryProfile.diploma}
                      />
                      <ProfileDetail
                        label="Compétences déclarées"
                        value={item.beneficiaryProfile.skills.join(", ")}
                      />
                      <ProfileDetail
                        label="Domaines d’accompagnement souhaités"
                        value={item.beneficiaryProfile.focusAreas.join(", ")}
                      />
                        </>
                      )}
                    </dl>
                  </section>
                  {item.reviewDecision === "approved" ? (
                    <section className="rounded-md bg-[#f5f4f1] p-4 text-sm leading-6">
                      <p className="font-semibold">Dossier validé</p>
                      {item.matricule ? (
                        <p>
                          Matricule de simulation FNE : {item.matricule}
                        </p>
                      ) : (
                        <p>
                          Aucun matricule n’est enregistré pour cette validation.
                        </p>
                      )}
                      {item.reviewNote ? (
                        <p>
                          <strong>Message transmis :</strong>{" "}
                          {item.reviewNote}
                        </p>
                      ) : null}
                    </section>
                  ) : (
                    <>
                      {item.reviewDecision === "needs_documents" ? (
                        <section className="mb-4 rounded-md bg-[#fff9ed] p-4 text-sm leading-6 text-[#77400f]">
                          <p className="font-semibold">
                            Pièces complémentaires en attente
                          </p>
                          {item.reviewNote ? (
                            <p>
                              <strong>Message transmis :</strong>{" "}
                              {item.reviewNote}
                            </p>
                          ) : null}
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                            {item.missingDocuments.map((documentId) => {
                              const document =
                                fnePhysicalDossierDocuments.find(
                                  (item) => item.id === documentId,
                                );
                              return document ? (
                                <li key={documentId}>{document.label}</li>
                              ) : null;
                            })}
                          </ul>
                          <p className="mt-1 text-xs">
                            Tu peux reprendre la revue après réception physique
                            des pièces.
                          </p>
                        </section>
                      ) : null}
                      <ReviewControls
                        assignmentId={item.id}
                        pending={pendingAction !== null}
                        submittingDecision={
                          pendingAction?.assignmentId === item.id
                            ? pendingAction.decision
                            : null
                        }
                        onSubmit={(decision, missingDocuments, note) =>
                          submitReview(
                            item.id,
                            decision,
                            missingDocuments,
                            note,
                          )
                        }
                      />
                    </>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-6 text-sm leading-6 text-[#626b64]">
            Aucun dossier de test ne vous est actuellement attribué dans cette
            zone.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ValidatedCasesSummary({
  cases,
}: {
  cases: FneAgentAssignedCase[];
}) {
  const validatedCases = cases.filter(
    (item) => item.reviewDecision === "approved",
  );

  return (
    <Card className="gap-0 border border-[#b8dfc4] bg-white py-0 shadow-none">
      <CardHeader className="gap-1 px-4 py-4 sm:px-6">
        <CardTitle className="text-lg font-semibold text-[#173b25]">
          Dossiers validés par vous ({validatedCases.length})
        </CardTitle>
        <p className="text-sm text-[#626b64]">
          Retrouvez les dossiers que vous avez validés et leur matricule.
        </p>
      </CardHeader>
      <CardContent className="px-4 pb-5 sm:px-6">
        {validatedCases.length ? (
          <ul className="divide-y divide-[#e5eee7]">
            {validatedCases.map((item) => (
              <li
                id={`validated-${item.id}`}
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#26392d]">
                    {item.candidateName}
                  </p>
                  <p className="text-xs text-[#5b665e]">
                    {item.targetRole} · {item.city}, {item.region}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#17643a]">
                    Matricule : {item.matricule ?? "Non attribué"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <time
                    dateTime={item.decidedAt ?? item.assignedAt}
                    className="text-xs text-[#5b665e]"
                  >
                    Validé le{" "}
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                    }).format(new Date(item.decidedAt ?? item.assignedAt))}
                  </time>
                  <Link
                    href={`/espace/agent-fne/dossiers#${item.id}`}
                    className="text-xs font-semibold text-[#087a49] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Ouvrir le dossier
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-md bg-[#f4faf5] p-3 text-sm text-[#5b665e]">
            Aucun dossier n’a encore été validé.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ReviewControls({
  assignmentId,
  pending,
  submittingDecision,
  onSubmit,
}: {
  assignmentId: string;
  pending: boolean;
  submittingDecision: "approved" | "needs_documents" | null;
  onSubmit: (
    decision: "approved" | "needs_documents",
    missingDocuments: FnePhysicalDossierDocumentId[],
    note: string,
  ) => Promise<boolean>;
}) {
  const [missingDocuments, setMissingDocuments] = useState<
    FnePhysicalDossierDocumentId[]
  >([]);
  const [note, setNote] = useState("");

  function toggleDocument(documentId: FnePhysicalDossierDocumentId) {
    setMissingDocuments((current) =>
      current.includes(documentId)
        ? current.filter((id) => id !== documentId)
        : [...current, documentId],
    );
  }

  async function submit(
    decision: "approved" | "needs_documents",
    documents: FnePhysicalDossierDocumentId[],
  ) {
    const succeeded = await onSubmit(decision, documents, note);
    if (succeeded) {
      setNote("");
      setMissingDocuments([]);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-[#d3d8df] p-4">
      <div>
        <h2 className="font-semibold text-[#26392d]">
          Revue du dossier physique
        </h2>
        <p className="mt-1 text-xs leading-5 text-[#68726b]">
          Liste publiée par le FNE. Sélectionne uniquement les pièces que le
          bénéficiaire doit encore présenter.
        </p>
      </div>
      <fieldset disabled={pending} className="space-y-2">
        <legend className="mb-2 text-sm font-medium">
          Pièces manquantes
        </legend>
        {fnePhysicalDossierDocuments.map((document) => {
          const inputId = `${assignmentId}-missing-${document.id}`;
          return (
            <label
              key={document.id}
              htmlFor={inputId}
              className="flex min-h-11 items-center gap-3 text-sm text-[#3d4640]"
            >
              <input
                id={inputId}
                type="checkbox"
                checked={missingDocuments.includes(document.id)}
                onChange={() => toggleDocument(document.id)}
                className="size-4 accent-[#087a49]"
              />
              {document.label}
            </label>
          );
        })}
      </fieldset>
      <label className="block space-y-1 text-sm font-medium text-[#3d4640]">
        Message ou précision à joindre à l’action (facultatif)
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          disabled={pending}
          maxLength={1000}
          rows={3}
          className="w-full rounded-md border border-[#d3d8df] px-3 py-2 text-sm font-normal disabled:bg-[#f4f4f2]"
        />
      </label>
      <p className="rounded-md bg-[#fff9ed] p-3 text-xs leading-5 text-[#77400f]">
        Après validation, un matricule de simulation unique préfixé FNE sera
        attribué. Ce numéro provisoire n’est pas un matricule officiel.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={pending || missingDocuments.length > 0}
          onClick={() => void submit("approved", [])}
          className="min-h-11 rounded-md bg-[#087a49] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submittingDecision === "approved"
            ? "Enregistrement…"
            : "Valider le dossier"}
        </button>
        <button
          type="button"
          disabled={pending || missingDocuments.length === 0}
          onClick={() =>
            void submit("needs_documents", missingDocuments)
          }
          className="min-h-11 rounded-md border border-[#b45a11] px-4 text-sm font-semibold text-[#8a4b05] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submittingDecision === "needs_documents"
            ? "Transmission…"
            : "Demander les pièces sélectionnées"}
        </button>
      </div>
    </section>
  );
}

function ProfileDetail({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-[#68726b]">{label}</dt>
      <dd className="mt-1 break-words text-[#26392d]">
        {value?.trim() || "Non renseigné"}
      </dd>
    </div>
  );
}

function formatSituation(situation: string | null) {
  const labels: Record<string, string> = {
    young_graduate: "Jeune diplômé·e",
    first_job: "Premier emploi",
    job_seeker: "En recherche d’emploi",
    career_change: "En reconversion",
    experienced_professional: "Professionnel·le expérimenté·e",
    returning_diaspora: "De retour de l’étranger",
    rural_job_seeker: "Projet professionnel en zone rurale",
    adapted_support: "Parcours d’insertion adapté",
  };
  return situation ? labels[situation] ?? situation : null;
}

function AssignmentStatus({
  status,
  reviewDecision,
}: {
  status: "queued" | "assigned" | "completed";
  reviewDecision: "approved" | "needs_documents" | null;
}) {
  const labels = {
    queued: "En attente d’attribution",
    assigned: "À valider",
    completed: "Revue terminée",
  } as const;
  const styles = {
    queued: "bg-[#fff4df] text-[#8a4b05]",
    assigned: "bg-[#fff4df] text-[#8a4b05]",
    completed: "bg-[#eaf9ef] text-[#155e35]",
  } as const;
  const style =
    status === "completed" && reviewDecision === "needs_documents"
      ? "bg-[#fff4df] text-[#8a4b05]"
      : styles[status];

  return (
    <span
      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${style}`}
    >
      {status === "completed" && reviewDecision === "needs_documents"
        ? "Pièces attendues"
        : labels[status]}
    </span>
  );
}
