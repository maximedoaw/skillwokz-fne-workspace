import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  ClipboardCheck,
  GraduationCap,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";

import { OpenSourceIdentityVerification } from "@/components/espace/open-source-identity-verification";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getLocalBiometricStatus,
  IdentifySyncError,
  type LocalBiometricStatus,
} from "@/lib/skillwokz-identify";
import { workspacePaths } from "@/lib/routes";

const sections = {
  verifications: {
    step: "ÉTAPE 1 SUR 5 · MON DOSSIER",
    title: "Vérifier les éléments de mon dossier",
    description:
      "Vérifie les informations de ton dossier. Un prototype expérimental de comparaison faciale est disponible uniquement en développement.",
    status:
      "Aucun contrôle automatique ne valide ou ne rejette un dossier FNE.",
    icon: ShieldCheck,
    previous: {
      label: "Retour à mon dossier",
      href: workspacePaths.beneficiary,
    },
    next: {
      label: "Préparer mon diagnostic",
      href: workspacePaths.beneficiaryDiagnostic,
    },
  },
  diagnostic: {
    step: "ÉTAPE 2 SUR 5",
    title: "Préparer mon diagnostic avec Suzan",
    description:
      "Le diagnostic doit aider à faire le point sur ton parcours, tes compétences et tes objectifs professionnels, puis à préparer une synthèse pour ton accompagnement.",
    status:
      "L’entretien avec Suzan et la génération du diagnostic ne sont pas encore disponibles dans cet espace. Tu peux déjà vérifier ton dossier et ajouter ton CV.",
    icon: MessageCircle,
    previous: {
      label: "Revoir les vérifications",
      href: workspacePaths.beneficiaryVerifications,
    },
    next: {
      label: "Voir la validation par un agent FNE",
      href: workspacePaths.beneficiaryAgentReview,
    },
  },
  "validation-agent": {
    step: "ÉTAPE 3 SUR 5",
    title: "Validation par un agent FNE",
    description:
      "Un conseiller FNE doit pouvoir examiner le dossier, la synthèse du diagnostic et les éventuelles alertes avant de confirmer l’orientation proposée.",
    status:
      "La revue humaine n’est pas encore connectée. Aucun agent n’a été notifié et aucun dossier n’a été validé depuis cette page.",
    icon: ShieldCheck,
    previous: {
      label: "Revoir le diagnostic",
      href: workspacePaths.beneficiaryDiagnostic,
    },
    next: {
      label: "Découvrir les propositions",
      href: workspacePaths.beneficiaryProposals,
    },
  },
  propositions: {
    step: "ÉTAPE 4 SUR 5",
    title: "Explorer les pistes adaptées",
    description:
      "Les offres et les formations peuvent être consultées depuis cet espace. Les recommandations personnalisées seront proposées quand le diagnostic et les catalogues seront connectés.",
    status:
      "Les recommandations personnalisées ne sont pas encore activées. Tu peux consulter les espaces de découverte ci-dessous.",
    icon: ClipboardCheck,
    previous: {
      label: "Retour à la validation FNE",
      href: workspacePaths.beneficiaryAgentReview,
    },
    next: {
      label: "Voir le suivi",
      href: workspacePaths.beneficiaryFollowUp,
    },
  },
  suivi: {
    step: "ÉTAPE 5 SUR 5",
    title: "Suivre mon parcours",
    description:
      "Cette étape est destinée au suivi de tes démarches, de tes formations et de ta situation professionnelle avec les équipes qui t’accompagnent.",
    status:
      "Aucun statut de candidature, résultat de formation ou rendez-vous n’est actuellement synchronisé ici. Les informations apparaîtront lorsque les services de suivi seront disponibles.",
    icon: ClipboardCheck,
    previous: {
      label: "Revoir les propositions",
      href: workspacePaths.beneficiaryProposals,
    },
    next: {
      label: "Retour à mon dossier",
      href: workspacePaths.beneficiary,
    },
  },
  offres: {
    step: "OFFRES D’EMPLOI",
    title: "Explorer les offres",
    description:
      "Consulte les opportunités d’emploi correspondant à ton projet professionnel et aux compétences de ton dossier.",
    status:
      "Le catalogue d’offres n’est pas encore connecté à ton espace. Les offres disponibles ne sont donc pas affichées ici.",
    icon: BriefcaseBusiness,
    previous: {
      label: "Retour à mon dossier",
      href: workspacePaths.beneficiary,
    },
    next: {
      label: "Explorer les formations",
      href: workspacePaths.beneficiaryTraining,
    },
  },
  formation: {
    step: "FORMATIONS",
    title: "Explorer les formations",
    description:
      "Les pistes de formation pourront être rapprochées de tes compétences, de ton métier recherché et de tes objectifs.",
    status:
      "Le catalogue de formations n’est pas encore connecté à ton espace. Aucune formation n’est actuellement réservable depuis cette page.",
    icon: GraduationCap,
    previous: {
      label: "Explorer les offres",
      href: workspacePaths.beneficiaryOpportunities,
    },
    next: {
      label: "Retour à mon dossier",
      href: workspacePaths.beneficiary,
    },
  },
} as const;

export default async function BeneficiarySectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const content = Object.entries(sections).find(
    ([key]) => key === section,
  )?.[1];

  if (!content) {
    notFound();
  }

  let localBiometricStatus: LocalBiometricStatus | null = null;
  let localBiometricConfigurationUnavailable = false;
  if (section === "verifications") {
    if (
      process.env.NODE_ENV === "development" &&
      process.env.OPEN_SOURCE_BIOMETRIC_PILOT === "true"
    ) {
      try {
        localBiometricStatus = await getLocalBiometricStatus();
      } catch (error) {
        if (!(error instanceof IdentifySyncError)) {
          throw error;
        }
        localBiometricConfigurationUnavailable = true;
        console.error("Could not load local biometric pilot status.", {
          reason: error.reason,
          statusCode: error.statusCode,
        });
      }
    }
  }

  const Icon = content.icon;

  return (
    <main className="space-y-5 pb-2 sm:space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-[#087a49]">
          {content.step}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#17231b] sm:text-3xl">
          {content.title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[#5b665e] sm:text-base">
          {content.description}
        </p>
      </header>

      {section === "propositions" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <DiscoveryCard
            href={workspacePaths.beneficiaryOpportunities}
            icon={<BriefcaseBusiness size={19} aria-hidden="true" />}
            title="Offres d’emploi"
            description="Accéder à l’espace de consultation des opportunités."
          />
          <DiscoveryCard
            href={workspacePaths.beneficiaryTraining}
            icon={<GraduationCap size={19} aria-hidden="true" />}
            title="Formations"
            description="Accéder à l’espace de découverte des formations."
          />
        </div>
      ) : null}

      {section === "verifications" ? (
        <OpenSourceIdentityVerification
          enabled={localBiometricStatus?.enabled ?? false}
          unavailableReason={
            localBiometricConfigurationUnavailable
              ? "configuration"
              : localBiometricStatus?.reason ?? "disabled"
          }
        />
      ) : (
        <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
          <CardHeader className="flex flex-row items-start gap-3 px-4 pt-5 sm:px-6 sm:pt-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#edfaf1] text-[#087a49]">
              <Icon size={21} aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <CardTitle className="text-lg font-semibold text-[#22372a]">
                État de cette étape
              </CardTitle>
              <p className="text-sm leading-5 text-[#657168]">
                Cette page présente le parcours prévu sans laisser croire qu’un
                service non connecté a déjà effectué une action.
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-4 sm:p-6 sm:pt-4">
            <p
              role="status"
              className="rounded-md border border-[#e4e6df] bg-[#f7f7f3] p-4 text-sm leading-6 text-[#4f5c53]"
            >
              {content.status}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={content.previous.href}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-3 text-center text-sm font-semibold text-[#17643a] transition-colors hover:bg-[#f1f8f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          {content.previous.label}
        </Link>
        <Link
          href={content.next.href}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#087a49] px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#06663d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
        >
          {content.next.label}
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}

function DiscoveryCard({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-24 items-center gap-3 rounded-lg border border-[#dce2dc] bg-white p-4 transition-colors hover:border-[#a9daba] hover:bg-[#f9fcfa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#edfaf1] text-[#087a49]">
        {icon}
      </span>
      <span>
        <span className="block font-semibold text-[#26392d]">{title}</span>
        <span className="mt-1 block text-sm leading-5 text-[#657168]">
          {description}
        </span>
      </span>
      <ArrowRight
        size={16}
        className="ml-auto shrink-0 text-[#087a49]"
        aria-hidden="true"
      />
    </Link>
  );
}
