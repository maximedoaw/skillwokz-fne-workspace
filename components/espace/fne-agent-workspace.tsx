import {
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  FileCheck2,
  FileClock,
  FolderOpen,
  GraduationCap,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type FneAgentSection =
  | "dashboard"
  | "validation"
  | "dossiers"
  | "offres"
  | "impact";

const sectionContent: Record<
  FneAgentSection,
  { title: string; description: string }
> = {
  dashboard: {
    title: "Tableau de bord",
    description: "Vue d’ensemble de votre activité d’accompagnement FNE.",
  },
  validation: {
    title: "À valider",
    description: "Dossiers transmis pour une revue humaine.",
  },
  dossiers: {
    title: "Mes dossiers",
    description: "Parcours, propositions et suivis associés aux bénéficiaires.",
  },
  offres: {
    title: "Offres et formations",
    description: "Catalogue des opportunités à proposer aux chercheurs d’emploi.",
  },
  impact: {
    title: "Tableau d’impact",
    description: "Résultats mesurés sur les parcours et insertions confirmées.",
  },
};

export function FneAgentWorkspace({
  section,
}: {
  section: FneAgentSection;
}) {
  const content = sectionContent[section];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
          {content.title}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[#5b625e] sm:text-base">
          {content.description}
        </p>
      </header>

      {section === "dashboard" ? <DashboardContent /> : null}
      {section === "validation" ? <ValidationContent /> : null}
      {section === "dossiers" ? <DossiersContent /> : null}
      {section === "offres" ? <OffersContent /> : null}
      {section === "impact" ? <ImpactContent /> : null}
    </div>
  );
}

function DashboardContent() {
  const metrics = [
    { title: "À valider", Icon: FileClock, detail: "Données non connectées" },
    {
      title: "Diagnostics en cours",
      Icon: Users,
      detail: "Données non connectées",
    },
    {
      title: "En formation ou en recherche",
      Icon: GraduationCap,
      detail: "Données non connectées",
    },
    {
      title: "Insertions à confirmer",
      Icon: BriefcaseBusiness,
      detail: "Données non connectées",
      highlight: true,
    },
  ];

  return (
    <>
      <section
        aria-label="Indicateurs de l’activité"
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {metrics.map(({ title, Icon, detail, highlight }) => (
          <Card
            key={title}
            className={`gap-3 border py-4 shadow-none ${
              highlight
                ? "border-[#f1d49e] bg-[#fff9ed]"
                : "border-[#d3d8df] bg-white"
            }`}
          >
            <CardContent className="space-y-2 px-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm leading-5 text-[#5b625e]">{title}</p>
                <Icon
                  size={18}
                  className={highlight ? "text-[#a64c05]" : "text-[#087a49]"}
                  aria-hidden="true"
                />
              </div>
              <p className="text-3xl font-semibold text-[#111111]">—</p>
              <p className="text-xs leading-4 text-[#7a817c]">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <ValidationQueue compact />

      <p className="flex items-start gap-2 text-xs leading-5 text-[#68726b]">
        <ChartNoAxesColumnIncreasing
          size={16}
          className="mt-0.5 shrink-0"
          aria-hidden="true"
        />
        Les chiffres ne seront affichés qu’après activation des accès et
        connexion des services de suivi.
      </p>
    </>
  );
}

function ValidationContent() {
  return (
    <ValidationQueue />
  );
}

function ValidationQueue({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
      <CardHeader className="gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <CardTitle className="text-lg font-semibold text-[#111111]">
            {compact ? "File à valider" : "Dossiers en attente"}
          </CardTitle>
          <p className="mt-1 text-sm text-[#626b64]">
            Aucun dossier bénéficiaire n’est accessible pour ce profil.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterPill label="Tous" active />
          <FilterPill label="Complément reçu" />
          <FilterPill label="Les plus anciens" />
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-5 sm:px-6">
        <div className="hidden grid-cols-[1.2fr_1fr_1fr_1fr] border-b border-[#e5e7e5] px-3 py-3 text-xs font-medium text-[#626b64] md:grid">
          <span>Chercheur</span>
          <span>Profil</span>
          <span>Contrôles</span>
          <span>Reçu</span>
        </div>
        <EmptyState
          title="La file de validation est vide"
          description="Les dossiers apparaîtront ici uniquement après l’attribution d’une habilitation et le raccordement du service de dossiers."
        />
      </CardContent>
      <div className="border-t border-[#e5e7e5] px-4 py-3 text-xs leading-5 text-[#68726b] sm:px-6">
        Les contrôles automatiques ne remplacent pas la revue humaine et ne
        doivent pas entraîner de rejet automatique.
      </div>
      {!compact ? (
        <div className="px-4 pb-5 sm:px-6">
          <Link
            href="/espace/agent-fne/validation/decision"
            className="text-sm font-medium text-[#087a49] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Voir l’aperçu de l’écran de décision
          </Link>
        </div>
      ) : null}
    </Card>
  );
}

function DossiersContent() {
  return (
    <>
      <div className="flex flex-wrap gap-2" aria-label="Filtres de dossiers">
        <FilterPill label="Tous" active />
        <FilterPill label="En cours" />
        <FilterPill label="Propositions" />
        <FilterPill label="Insertion à confirmer" />
      </div>
      <Card className="border border-[#d3d8df] bg-white py-0 shadow-none">
        <CardContent className="p-4 sm:p-6">
          <EmptyState
            title="Aucun dossier attribué"
            description="Après validation de votre habilitation, les dossiers autorisés et leur étape de parcours seront consultables ici."
          />
        </CardContent>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <FeatureCard
          title="Parcours bénéficiaire"
          description="Étapes, diagnostic et propositions"
          Icon={FolderOpen}
        />
        <FeatureCard
          title="Insertions à confirmer"
          description="Déclarations nécessitant une vérification"
          Icon={BriefcaseBusiness}
        />
      </div>
      <Link
        href="/espace/agent-fne/dossiers/insertion"
        className="text-sm font-medium text-[#087a49] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        Voir l’aperçu de la fiche d’insertion
      </Link>
    </>
  );
}

function OffersContent() {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled
          className="min-h-11 rounded-md bg-[#111111] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Ajouter une offre partenaire
        </button>
      </div>
      <div className="flex flex-col gap-3 lg:flex-row">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Rechercher un métier ou une formation</span>
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#69716b]"
            aria-hidden="true"
          />
          <input
            type="search"
            disabled
            placeholder="Rechercher un métier, une formation…"
            className="min-h-12 w-full rounded-md border border-[#d3d8df] bg-white pl-10 pr-3 text-sm text-[#3d4640] placeholder:text-[#737a75] disabled:cursor-not-allowed disabled:bg-[#f4f4f2]"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterPill label="Tout" active />
          <FilterPill label="Formations" />
          <FilterPill label="Emplois" />
          <FilterPill label="Stages" />
          <FilterPill label="Reconversion" />
        </div>
      </div>
      <Card className="border border-[#d3d8df] bg-white py-0 shadow-none">
        <CardContent className="p-4 sm:p-6">
          <EmptyState
            title="Le catalogue n’est pas encore connecté"
            description="Les offres d’emploi et de formation seront proposées ici lorsqu’un catalogue partenaire sera disponible."
          />
        </CardContent>
      </Card>
    </>
  );
}

function ImpactContent() {
  const metrics = [
    "Bénéficiaires accompagnés",
    "Parcours complétés",
    "Insertions confirmées",
    "Coût par insertion",
  ];
  const stages = [
    "Dossiers envoyés",
    "Diagnostics réalisés",
    "Dossiers validés",
    "Formations terminées",
    "Entretiens passés",
    "Insertions confirmées",
  ];

  return (
    <>
      <div className="flex flex-col gap-3 rounded-lg border border-[#d3d8df] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex flex-col gap-1 text-sm font-medium text-[#414a44]">
          Cohorte
          <select
            disabled
            defaultValue=""
            className="min-h-11 rounded-md border border-[#d3d8df] bg-[#f4f4f2] px-3 text-sm disabled:cursor-not-allowed"
          >
            <option value="">Aucune cohorte disponible</option>
          </select>
        </label>
        <button
          type="button"
          disabled
          className="min-h-11 rounded-md border border-[#a5d7b6] px-4 text-sm font-semibold text-[#17643a] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Exporter le rapport
        </button>
      </div>

      <section
        aria-label="Indicateurs d’impact"
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {metrics.map((metric, index) => (
          <StatCard
            key={metric}
            title={metric}
            value="—"
            detail={index === 3 ? "FCFA · données indisponibles" : "Données indisponibles"}
            highlight={index === 2}
          />
        ))}
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
          <CardHeader className="px-4 py-4 sm:px-6">
            <CardTitle className="text-lg">Parcours de la cohorte</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0 px-4 pb-4 sm:px-6">
            {stages.map((stage, index) => (
              <div
                key={stage}
                className={`flex items-center justify-between gap-3 border-t border-[#e5e7e5] py-3 text-sm ${
                  index === stages.length - 1
                    ? "rounded-md bg-[#eaf9ef] px-3 font-semibold text-[#155e35]"
                    : "text-[#3e4741]"
                }`}
              >
                <span>{stage}</span>
                <span className="shrink-0 text-[#68726b]">— · — %</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
          <CardHeader className="px-4 py-4 sm:px-6">
            <CardTitle className="text-lg">Progression des compétences</CardTitle>
            <p className="text-sm leading-5 text-[#626b64]">
              Aucun résultat n’est calculé sans données de suivi vérifiées.
            </p>
          </CardHeader>
          <CardContent className="px-4 pb-5 text-sm text-[#68726b] sm:px-6">
            Les mesures d’insertion ne seront comptabilisées qu’après
            confirmation et vérification.
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function FeatureCard({
  title,
  description,
  Icon,
}: {
  title: string;
  description: string;
  Icon: typeof FolderOpen;
}) {
  return (
    <Card className="border border-[#d3d8df] bg-white py-0 shadow-none">
      <CardContent className="flex items-start gap-3 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#eaf9ef] text-[#087a49]">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-semibold text-[#26392d]">{title}</h2>
          <p className="mt-1 text-sm leading-5 text-[#657168]">
            {description}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({
  title,
  value,
  detail,
  highlight = false,
}: {
  title: string;
  value: string;
  detail: string;
  highlight?: boolean;
}) {
  return (
    <Card
      className={`gap-2 border py-4 shadow-none ${
        highlight
          ? "border-[#a5d7b6] bg-[#eaf9ef]"
          : "border-[#d3d8df] bg-white"
      }`}
    >
      <CardContent className="space-y-1 px-4">
        <p className="text-sm leading-5 text-[#626b64]">{title}</p>
        <p className="text-3xl font-semibold text-[#111111]">{value}</p>
        <p className="text-xs leading-4 text-[#68726b]">{detail}</p>
      </CardContent>
    </Card>
  );
}

function FilterPill({
  label,
  active = false,
}: {
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      disabled
      aria-pressed={active}
      className={`min-h-10 shrink-0 rounded-md border px-3 text-xs font-medium sm:text-sm ${
        active
          ? "border-[#111111] bg-[#111111] text-white"
          : "border-[#d3d8df] bg-white text-[#3d4640]"
      } disabled:cursor-not-allowed disabled:opacity-70`}
    >
      {label}
    </button>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center px-4 py-8 text-center">
      <span className="mb-3 grid size-11 place-items-center rounded-full bg-[#f1f3f0] text-[#68726b]">
        <FileCheck2 size={21} aria-hidden="true" />
      </span>
      <h2 className="font-semibold text-[#26392d]">{title}</h2>
      <p className="mt-2 max-w-xl text-sm leading-5 text-[#657168]">
        {description}
      </p>
    </div>
  );
}
