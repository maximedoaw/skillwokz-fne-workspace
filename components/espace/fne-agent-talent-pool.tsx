"use client";

import { Search, UserRoundSearch } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OnboardingDraft } from "@/lib/onboarding";

type TalentProfile = {
  userId: string;
  accountName: string;
  email: string;
  emailVerified: boolean;
  profile: OnboardingDraft;
  completedAt: string | null;
  identityDocumentUploadedAt: string | null;
  approvedAt: string;
};

type TalentPoolResponse = {
  profiles: TalentProfile[];
  page: number;
  pageSize: number;
  total: number;
};

const situationLabels: Record<string, string> = {
  young_graduate: "Jeune diplômé·e",
  first_job: "Premier emploi",
  job_seeker: "En recherche d’emploi",
  career_change: "En reconversion",
  experienced_professional: "Professionnel·le expérimenté·e",
  returning_diaspora: "De retour de l’étranger",
  rural_job_seeker: "Recherche d’emploi en zone rurale",
  adapted_support: "Parcours d’insertion adapté",
};

export function FneAgentTalentPool() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<TalentPoolResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const totalPages = result
    ? Math.max(1, Math.ceil(result.total / result.pageSize))
    : 1;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (submittedQuery) {
      params.set("q", submittedQuery);
    }

    async function loadTalentPool() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/fne-agent/talent-pool?${params.toString()}`,
          { cache: "no-store", signal: controller.signal },
        );
        const body: unknown = await response.json();
        if (!response.ok) {
          const apiError =
            body &&
            typeof body === "object" &&
            "error" in body &&
            typeof body.error === "string"
              ? body.error
              : null;
          throw new Error(
            apiError ?? "Le vivier de talents n’a pas pu être chargé.",
          );
        }
        if (
          !body ||
          typeof body !== "object" ||
          !("profiles" in body) ||
          !Array.isArray(body.profiles) ||
          !("page" in body) ||
          typeof body.page !== "number" ||
          !("pageSize" in body) ||
          typeof body.pageSize !== "number" ||
          !("total" in body) ||
          typeof body.total !== "number"
        ) {
          throw new Error("Le serveur a renvoyé une réponse invalide.");
        }
        setResult(body as TalentPoolResponse);
      } catch (caughtError) {
        if (controller.signal.aborted) {
          return;
        }
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Le vivier de talents n’a pas pu être chargé.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadTalentPool();
    return () => controller.abort();
  }, [page, submittedQuery]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSubmittedQuery(query.trim());
  }

  function clearSearch() {
    setQuery("");
    setSubmittedQuery("");
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <Card className="gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
        <CardHeader className="flex flex-row items-start gap-3 px-4 py-4 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#eaf9ef] text-[#087a49]">
            <UserRoundSearch size={20} aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="text-lg text-[#26392d]">
              Répertoire national des talents validés
            </CardTitle>
            <p className="mt-1 text-sm leading-5 text-[#626b64]">
              Profils dont le compte est confirmé et dont le dossier a été
              approuvé par un conseiller FNE, quelle que soit l’agence.
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 border-t border-[#e5e7e5] p-4 sm:p-6">
          <p
            role="note"
            className="rounded-md border border-[#f1d49e] bg-[#fff9ed] p-3 text-sm leading-5 text-[#77400f]"
          >
            Vivier de démonstration réservé au développement : n’y consultez
            aucune donnée réelle. L’accès au vivier repose sur deux validations
            enregistrées : le compte/e-mail confirmé et le dossier approuvé
            par un conseiller FNE. Le prototype biométrique ne fournit pas de
            verdict final persistant et n’est pas utilisé pour cette sélection.
          </p>
          <form
            onSubmit={submitSearch}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">
                Rechercher un candidat par nom, adresse e-mail, métier ou ville
              </span>
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#68726b]"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                maxLength={100}
                placeholder="Nom, e-mail, métier, ville, région ou compétence"
                className="min-h-11 w-full rounded-md border border-[#cbd2cc] bg-white pl-10 pr-3 text-sm outline-none focus-visible:border-[#087a49] focus-visible:ring-2 focus-visible:ring-[#087a49]/20"
              />
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-md bg-[#111111] px-5 text-sm font-semibold text-white hover:bg-[#2f3431] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a49]"
            >
              Rechercher
            </button>
            {submittedQuery ? (
              <button
                type="button"
                onClick={clearSearch}
                className="min-h-11 rounded-md border border-[#cbd2cc] px-4 text-sm font-medium text-[#3d4640] hover:bg-[#f5f6f4]"
              >
                Effacer
              </button>
            ) : null}
          </form>
          {result ? (
            <p aria-live="polite" className="text-sm text-[#626b64]">
              {result.total} profil{result.total === 1 ? "" : "s"} trouvé
              {result.total === 1 ? "" : "s"}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}
      {isLoading ? (
        <p role="status" className="text-sm text-[#626b64]">
          Chargement des profils…
        </p>
      ) : result?.profiles.length ? (
        <ul className="space-y-4">
          {result.profiles.map((candidate) => (
            <li key={candidate.userId}>
              <TalentProfileCard candidate={candidate} />
            </li>
          ))}
        </ul>
      ) : !error ? (
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-6 text-sm text-[#626b64]">
            {result?.total
              ? "Aucun profil ne correspond à cette recherche."
              : "Aucun profil avec compte confirmé et dossier FNE approuvé n’est disponible."}
          </CardContent>
        </Card>
      ) : null}

      {result && totalPages > 1 ? (
        <nav
          aria-label="Pagination du vivier de talents"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-[#626b64]">
            Page {result.page} sur {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => current - 1)}
              className="min-h-11 rounded-md border border-[#cbd2cc] px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              Précédent
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((current) => current + 1)}
              className="min-h-11 rounded-md border border-[#cbd2cc] px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              Suivant
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

function TalentProfileCard({ candidate }: { candidate: TalentProfile }) {
  const profile = candidate.profile;
  const goal =
    profile.goal === "Autre" ? profile.customGoal : profile.goal;
  const targetRole =
    profile.targetRole === "Autre"
      ? profile.customTargetRole
      : profile.targetRole;

  const fields = [
    {
      label: "Situation",
      value: profile.situation
        ? situationLabels[profile.situation] ?? profile.situation
        : null,
    },
    { label: "Objectif professionnel", value: goal },
    { label: "Métier recherché", value: targetRole },
    { label: "Diplôme", value: profile.diploma },
    { label: "Ville", value: profile.city },
    { label: "Région", value: profile.region },
    {
      label: "Compétences",
      value: profile.skills?.length ? profile.skills.join(", ") : null,
    },
    {
      label: "Domaines d’accompagnement",
      value: profile.focusAreas?.length ? profile.focusAreas.join(", ") : null,
    },
    {
      label: "Langue préférée",
      value:
        profile.language === "fr"
          ? "Français"
          : profile.language === "en"
            ? "Anglais"
            : null,
    },
    {
      label: "Consentement d’onboarding",
      value: profile.consent ? "Confirmé" : "Non renseigné",
    },
    {
      label: "Profil complété le",
      value: candidate.completedAt
        ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
            new Date(candidate.completedAt),
          )
        : null,
    },
  ];

  return (
    <Card className="gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
      <CardHeader className="gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate text-lg text-[#26392d]">
              {[profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
                candidate.accountName}
            </CardTitle>
            <a
              href={`mailto:${candidate.email}`}
              className="mt-1 block truncate text-sm text-[#087a49] underline underline-offset-4"
            >
              {candidate.email}
            </a>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span
              className={`rounded-full px-2.5 py-1 ${
                candidate.emailVerified
                  ? "bg-[#eaf9ef] text-[#155e35]"
                  : "bg-[#fff4df] text-[#8a4b05]"
              }`}
            >
              E-mail {candidate.emailVerified ? "confirmé" : "non confirmé"}
            </span>
            <span className="rounded-full bg-[#eaf9ef] px-2.5 py-1 text-[#155e35]">
              Vérifié pour le vivier
            </span>
          </div>
        </div>
        <p className="text-xs leading-5 text-[#68726b]">
          Dossier FNE approuvé le{" "}
          {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
            new Date(candidate.approvedAt),
          )}
          .{" "}
          Pièce d’identité :{" "}
          {candidate.identityDocumentUploadedAt
            ? `déposée le ${new Intl.DateTimeFormat("fr-FR", {
                dateStyle: "medium",
              }).format(new Date(candidate.identityDocumentUploadedAt))}`
            : "non déposée"}
          .
        </p>
      </CardHeader>
      <CardContent className="border-t border-[#e5e7e5] px-4 py-4 sm:px-6">
        <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {fields.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium text-[#68726b]">{label}</dt>
              <dd className="mt-1 break-words text-sm text-[#26392d]">
                {value?.trim() || "Non renseigné"}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
