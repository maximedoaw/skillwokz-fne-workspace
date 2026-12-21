import Link from "next/link";
import { ArrowLeft, Check, CircleAlert } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function FneAgentDecisionPreview() {
  const checklist = [
    "Identité et contact",
    "Diplôme et justificatif",
    "Pièce d’identité",
    "Consentement au partage",
  ];

  return (
    <div className="space-y-5">
      <Link
        href="/espace/agent-fne/validation"
        className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#087a49] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Retour à la validation
      </Link>
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-[#626b64]">À valider · Aperçu de décision</p>
          <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
            Revue du dossier
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#5b625e]">
            Les informations du chercheur et du diagnostic seront visibles
            seulement après habilitation et attribution d’un dossier.
          </p>
        </div>
        <span className="w-fit rounded-md border border-[#f1d49e] bg-[#fff9ed] px-3 py-2 text-sm font-medium text-[#77400f]">
          Aperçu · données indisponibles
        </span>
      </header>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardHeader>
            <CardTitle>Dossier</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[#e5e7e5]">
              {checklist.map((item) => (
                <li
                  key={item}
                  className="flex min-h-14 items-center justify-between gap-3 py-3 text-sm"
                >
                  <span>{item}</span>
                  <span className="shrink-0 text-[#68726b]">
                    À vérifier
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-5 text-[#68726b]">
              Les statuts seront renseignés à partir des pièces réellement
              déposées et consultables par l’agent habilité.
            </p>
          </CardContent>
        </Card>

        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardHeader>
            <CardTitle>Diagnostic et pistes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md bg-[#f5f4f1] p-4">
              <p className="font-semibold">Synthèse du diagnostic</p>
              <p className="mt-2 text-sm leading-6 text-[#626b64]">
                Une synthèse validée apparaîtra ici lorsqu’un dossier aura été
                partagé avec l’agent.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {["Compétences", "Écarts à explorer", "Disponibilités"].map(
                (label) => (
                  <span
                    key={label}
                    className="rounded-md bg-[#eaf9ef] px-3 py-2 text-xs font-medium text-[#155e35]"
                  >
                    {label} · non renseigné
                  </span>
                ),
              )}
            </div>
            <label className="block space-y-2 text-sm font-medium">
              Note de l’agent (facultatif)
              <textarea
                disabled
                rows={4}
                placeholder="Disponible après activation des accès."
                className="w-full rounded-md border border-[#d3d8df] bg-[#f4f4f2] px-3 py-2 text-sm disabled:cursor-not-allowed"
              />
            </label>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-[#d3d8df] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm leading-5 text-[#626b64]">
          <CircleAlert
            size={18}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          Toute décision doit faire l’objet d’une revue humaine autorisée.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled
            className="min-h-11 rounded-md border border-[#d3d8df] px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Demander un complément
          </button>
          <button
            type="button"
            disabled
            className="min-h-11 rounded-md bg-[#111111] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Valider et voir les propositions
          </button>
        </div>
      </div>
    </div>
  );
}

export function FneAgentInsertionPreview() {
  const stages = [
    "Dossier validé",
    "Proposition choisie",
    "Entretien passé",
    "Embauche à confirmer",
  ];
  const methods = [
    "Confirmation par l’employeur sur SkillWokz",
    "Copie du contrat ou attestation",
    "Appel à l’employeur (noté par l’agent)",
  ];

  return (
    <div className="space-y-5">
      <Link
        href="/espace/agent-fne/dossiers"
        className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#087a49] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Retour aux dossiers
      </Link>
      <header className="space-y-2">
        <p className="text-sm text-[#626b64]">Mes dossiers · Aperçu insertion</p>
        <h1 className="text-2xl font-semibold sm:text-3xl">
          Suivi de l’insertion
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[#5b625e]">
          Cette fiche reste vide tant qu’aucun dossier ne vous est attribué.
          Les informations d’emploi ne sont jamais simulées.
        </p>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardHeader>
            <CardTitle>Étapes du parcours</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4">
              {stages.map((stage, index) => (
                <li key={stage} className="flex items-center gap-3 text-sm">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full ${
                      index === stages.length - 1
                        ? "border-2 border-[#c56a06] text-[#9b4b00]"
                        : "bg-[#eaf9ef] text-[#087a49]"
                    }`}
                  >
                    {index === stages.length - 1 ? (
                      index + 1
                    ) : (
                      <Check size={16} aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={
                      index === stages.length - 1
                        ? "font-semibold"
                        : "text-[#626b64]"
                    }
                  >
                    {stage}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card className="border-2 border-[#16854d] bg-white shadow-none">
          <CardHeader>
            <CardTitle>Confirmer l’insertion</CardTitle>
            <p className="text-sm text-[#626b64]">
              Employeur, poste, contrat et date de début seront chargés depuis
              une déclaration à vérifier.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <fieldset disabled className="space-y-3">
              <legend className="text-sm font-medium">
                Méthode de vérification
              </legend>
              {methods.map((method, index) => (
                <label
                  key={method}
                  className="flex min-h-11 items-center gap-3 text-sm text-[#454d47]"
                >
                  <input
                    type="radio"
                    name="verification-method"
                    value={method}
                    defaultChecked={index === 0}
                  />
                  {method}
                </label>
              ))}
            </fieldset>
            <div className="rounded-md bg-[#eaf9ef] px-4 py-3 text-sm leading-5 text-[#155e35]">
              Aucune insertion n’est en attente de confirmation sur ce compte.
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled
                className="min-h-11 rounded-md bg-[#111111] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Confirmer l’insertion
              </button>
              <button
                type="button"
                disabled
                className="min-h-11 rounded-md border border-[#d3d8df] px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Non confirmée
              </button>
            </div>
            <p className="text-xs leading-5 text-[#68726b]">
              Seule une insertion confirmée après vérification est comptabilisée
              dans le tableau d’impact.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
