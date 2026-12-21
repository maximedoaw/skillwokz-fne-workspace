import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { Suspense } from "react";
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

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BeneficiaryDiagnostic } from "@/components/espace/beneficiary-diagnostic";
import { DiagnosticTransitionLink } from "@/components/espace/diagnostic-transition-link";
import { auth } from "@/lib/auth";
import {
  ensureBeneficiaryAgentAssignment,
  getBeneficiaryQueuePosition,
  isFneAssignmentSimulationEnabled,
  type BeneficiaryAgentAssignment,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { hasBeneficiaryCv } from "@/lib/beneficiary-cv-context";
import { workspacePaths } from "@/lib/routes";

const sections = {
  diagnostic: {
    step: "ÉTAPE 2 SUR 5",
    title: "Préparer mon diagnostic avec Suzanne",
    description:
      "Le chat ou la visio avec Suzanne est facultatif, mais recommandé pour préparer ton orientation et limiter, selon ta situation, les entretiens en agence physique. Tu peux passer directement à l’étape suivante.",
    status:
      "Les transcriptions chat et visio sont conservées dans l’historique de ton compte. Elles ne sont pas partagées automatiquement avec un agent FNE, et la synthèse ne vaut pas validation du dossier.",
    icon: MessageCircle,
    previous: {
      label: "Revoir mon dossier et la vérification",
      href: workspacePaths.beneficiaryIdentityVerification,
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
      "L’affectation des dossiers est simulée en développement avec des profils de test et selon la région, la ville et la capacité des agents.",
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

export default function BeneficiarySectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main
          aria-busy="true"
          className="min-h-72 animate-pulse rounded-lg border border-[#dce2dc] bg-white"
        />
      }
    >
      <BeneficiarySectionContent params={params} />
    </Suspense>
  );
}

async function BeneficiarySectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (section === "verifications") {
    redirect(workspacePaths.beneficiaryIdentityVerification);
  }
  if (section === "diagnostic") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }
    return (
      <BeneficiaryDiagnostic
        hasUploadedCv={await hasBeneficiaryCv(session.user.id)}
      />
    );
  }
  let agentAssignment:
    | {
        enabled: boolean;
        assignment: BeneficiaryAgentAssignment | null;
        queuePosition: number | null;
      }
    | undefined;
  if (section === "validation-agent") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }

    const [profile] = await db
      .select({
        data: onboardingProfile.data,
        completedAt: onboardingProfile.completedAt,
      })
      .from(onboardingProfile)
      .where(eq(onboardingProfile.userId, session.user.id))
      .limit(1);

    if (
      profile?.completedAt &&
      profile.data.profileType === "beneficiary" &&
      isFneAssignmentSimulationEnabled()
    ) {
      const assignment = await ensureBeneficiaryAgentAssignment(
        session.user.id,
        profile.data,
      );
      agentAssignment = {
        enabled: true,
        assignment,
        queuePosition: assignment
          ? await getBeneficiaryQueuePosition(assignment)
          : null,
      };
    } else {
      agentAssignment = {
        enabled: isFneAssignmentSimulationEnabled(),
        assignment: null,
        queuePosition: null,
      };
    }
  }
  const content = Object.entries(sections).find(
    ([key]) => key === section,
  )?.[1];

  if (!content) {
    notFound();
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
            {section === "validation-agent" && agentAssignment ? (
              <BeneficiaryAgentAssignmentStatus {...agentAssignment} />
            ) : (
              content.status
            )}
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {content.previous.href === workspacePaths.beneficiaryDiagnostic ? (
          <DiagnosticTransitionLink
            href={content.previous.href}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-3 text-center text-sm font-semibold text-[#17643a] transition-colors hover:bg-[#f1f8f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            {content.previous.label}
          </DiagnosticTransitionLink>
        ) : (
          <Link
            href={content.previous.href}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-3 text-center text-sm font-semibold text-[#17643a] transition-colors hover:bg-[#f1f8f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            {content.previous.label}
          </Link>
        )}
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

function BeneficiaryAgentAssignmentStatus({
  enabled,
  assignment,
  queuePosition,
}: {
  enabled: boolean;
  assignment: BeneficiaryAgentAssignment | null;
  queuePosition: number | null;
}) {
  if (!enabled) {
    return (
      <>
        <strong>Simulation désactivée hors développement.</strong> Aucun
        dossier réel n’est affecté par cette fonctionnalité.
      </>
    );
  }
  if (!assignment) {
    return (
      <>
        <strong>Aucune affectation de test n’a été créée.</strong> Vérifie que
        ton profil de test contient une région et une ville desservies.
      </>
    );
  }
  if (assignment.status === "queued") {
    return (
      <>
        <strong>Dossier en file d’attente.</strong> Zone : {assignment.city},{" "}
        {assignment.region}
        {queuePosition ? ` · Position ${queuePosition}` : ""}. Les dossiers
        sont attribués dans l’ordre d’arrivée lorsqu’un agent de cette zone a
        de la capacité.
      </>
    );
  }
  if (assignment.status === "completed") {
    return (
      <>
        <strong>Revue de test terminée.</strong> Un agent de {assignment.city},{" "}
        {assignment.region} a clôturé la validation.
      </>
    );
  }

  return (
    <>
      <strong>Dossier attribué à un agent de ta zone.</strong> La revue de test
      est en cours à {assignment.city}, {assignment.region}.
    </>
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
