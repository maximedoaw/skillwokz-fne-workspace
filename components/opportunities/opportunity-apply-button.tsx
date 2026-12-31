"use client";

import { useState } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { workspacePaths } from "@/lib/routes";

type OpportunityType = "employment" | "training";
type NextStep = "login" | "onboarding" | "follow-up" | null;

type ApplyResponse = {
  alreadyApplied?: boolean;
  interviewRequired?: boolean;
  code?: string;
  error?: string;
};

export function OpportunityApplyButton({
  opportunityId,
  type,
}: {
  opportunityId: string;
  type: OpportunityType;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApplied, setIsApplied] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [nextStep, setNextStep] = useState<NextStep>(null);
  const [message, setMessage] = useState("");
  const [interviewRequired, setInterviewRequired] = useState(false);
  const actionLabel = type === "training" ? "M’inscrire" : "Postuler";

  async function apply() {
    setIsSubmitting(true);
    setMessage("");
    setNextStep(null);

    try {
      const response = await fetch(
        `/api/opportunities/${encodeURIComponent(opportunityId)}/applications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        },
      );
      const payload = (await response.json()) as ApplyResponse;

      if (response.status === 401) {
        setNextStep("login");
        setMessage("Connecte-toi pour envoyer ta candidature.");
        return;
      }

      if (response.status === 403) {
        if (payload.code === "FNE_MATRICULE_REQUIRED") {
          setNextStep("follow-up");
          setMessage(
            "Seuls les dossiers validés avec un matricule FNE peuvent candidater à une offre d’emploi.",
          );
        } else {
          setNextStep("onboarding");
          setMessage("Complète ton profil bénéficiaire pour continuer.");
        }
        return;
      }

      if (!response.ok) {
        setMessage(
          response.status === 404
            ? "Cette opportunité n’est plus disponible."
            : "La demande n’a pas pu être envoyée. Réessaie dans quelques instants.",
        );
        return;
      }

      const hasAppliedBefore = payload.alreadyApplied === true;
      setInterviewRequired(payload.interviewRequired === true);
      setAlreadyApplied(hasAppliedBefore);
      setIsApplied(true);
      setMessage(
        hasAppliedBefore
          ? "Tu as déjà envoyé ta candidature pour cette opportunité."
          : payload.interviewRequired
            ? "Ta candidature est enregistrée. Tu peux maintenant commencer ton entretien avec Suzanne."
          : type === "training"
            ? "Ton inscription a bien été transmise à l’organisme."
            : "Ta candidature a bien été transmise à l’organisme.",
      );
    } catch {
      setMessage(
        "Impossible de joindre le service. Vérifie ta connexion et réessaie.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-2">
      {isApplied ? (
        <Button
          type="button"
          disabled
          variant="outline"
          className="min-h-10 border-[#b9dfc4] bg-[#eaf9ef] px-4 text-[#17643a]"
        >
          {alreadyApplied ? "Déjà envoyé" : "Demande envoyée"}
        </Button>
      ) : (
        <Button
          type="button"
          onClick={apply}
          disabled={isSubmitting}
          className="min-h-10 bg-[#087a49] px-4 text-white hover:bg-[#06663d]"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              Envoi…
            </>
          ) : (
            actionLabel
          )}
        </Button>
      )}
      {message ? (
        <div className="max-w-xs text-xs leading-5 text-[#657168]" role="status">
          <p>{message}</p>
          {nextStep === "login" ? (
            <Link
              href="/connexion"
              className="font-semibold text-[#087a49] underline underline-offset-2"
            >
              Se connecter
            </Link>
          ) : nextStep === "onboarding" ? (
            <Link
              href="/onboarding"
              className="font-semibold text-[#087a49] underline underline-offset-2"
            >
              Compléter mon profil
            </Link>
          ) : nextStep === "follow-up" ? (
            <Link
              href={workspacePaths.beneficiaryFollowUp}
              className="font-semibold text-[#087a49] underline underline-offset-2"
            >
              Suivre mon dossier
            </Link>
          ) : null}
        </div>
      ) : null}
      {interviewRequired ? (
        <Link href={`/espace/chercheur-emploi/entretiens/${encodeURIComponent(opportunityId)}`}
          className="inline-block rounded-md bg-[#087a49] px-4 py-2 text-sm font-semibold text-white">
          Entretien avec Suzanne
        </Link>
      ) : null}
    </div>
  );
}
