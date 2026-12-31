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
} from "lucide-react";
import type { ReactNode } from "react";

import { AccountSettings } from "@/components/espace/account-settings";
import { PublishedOpportunities } from "@/components/opportunities/published-job-offers";
import { CandidateInterviewList } from "@/components/opportunities/candidate-interview-list";
import type { OfferSearchParams } from "@/components/opportunities/published-job-offers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BeneficiaryDiagnostic } from "@/components/espace/beneficiary-diagnostic";
import { BeneficiaryAssignmentStatusLive } from "@/components/espace/beneficiary-assignment-status-live";
import { DiagnosticTransitionLink } from "@/components/espace/diagnostic-transition-link";
import { auth } from "@/lib/auth";
import {
  ensureBeneficiaryAgentAssignment,
  getBeneficiaryAgentAssignment,
  getBeneficiaryAgentAssignmentReviewHistory,
  getBeneficiaryQueuePosition,
  isFneAssignmentSimulationEnabled,
  type BeneficiaryAgentAssignment,
  type BeneficiaryAgentReviewHistoryEntry,
} from "@/lib/beneficiary-agent-assignment";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import { hasBeneficiaryCv } from "@/lib/beneficiary-cv-context";
import { workspacePaths } from "@/lib/routes";

const sections = {
  diagnostic: {
    step: "ÉTAPE 2 SUR 4",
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
      label: "Suivre mon dossier",
      href: workspacePaths.beneficiaryFollowUp,
    },
  },
  suivi: {
    step: "ÉTAPE 3 SUR 4",
    title: "Suivre mon parcours",
    description:
      "Suis l’affectation et la validation de ton dossier par un agent FNE. Les propositions d’emploi et de formation seront accessibles après validation.",
    status:
      "Le statut de validation FNE et les pièces manquantes du dossier physique sont actualisés automatiquement.",
    icon: ClipboardCheck,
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
    step: "ÉTAPE 4 SUR 4",
    title: "Explorer les pistes adaptées",
    description:
      "Après validation de ton dossier par un agent FNE, consulte les opportunités d’emploi et de formation disponibles.",
    status:
      "Les recommandations personnalisées ne sont pas encore activées. Tu peux consulter les espaces de découverte ci-dessous.",
    icon: ClipboardCheck,
    previous: {
      label: "Retour au suivi de mon dossier",
      href: workspacePaths.beneficiaryFollowUp,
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
      "Retrouve les offres d’emploi publiées par les agents FNE et consulte les modalités de candidature.",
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
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: OfferSearchParams;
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
      <BeneficiarySectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function BeneficiarySectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: OfferSearchParams;
}) {
  const { section } = await params;
  if (section === "verifications") {
    redirect(workspacePaths.beneficiaryIdentityVerification);
  }
  if (section === "validation-agent") {
    redirect(workspacePaths.beneficiaryFollowUp);
  }
  if (
    ["propositions", "offres", "formation"].includes(section) &&
    isFneAssignmentSimulationEnabled()
  ) {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }
    const assignment = await getBeneficiaryAgentAssignment(session.user.id);
    if (assignment?.reviewDecision !== "approved") {
      redirect(workspacePaths.beneficiaryFollowUp);
    }
  }
  if (section === "parametres") {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      redirect("/connexion");
    }
    const assignment = await getBeneficiaryAgentAssignment(session.user.id);
    return (
      <AccountSettings
        role="beneficiary"
        userName={session.user.name}
        email={session.user.email}
        matricule={assignment?.matricule ?? null}
      />
    );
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
        reviewHistory: BeneficiaryAgentReviewHistoryEntry[];
      }
    | undefined;
  if (section === "suivi") {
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
        reviewHistory: assignment
          ? await getBeneficiaryAgentAssignmentReviewHistory(assignment.id)
          : [],
      };
    } else {
      agentAssignment = {
        enabled: isFneAssignmentSimulationEnabled(),
        assignment: null,
        queuePosition: null,
        reviewHistory: [],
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

      {section === "offres" || section === "formation" ? (
        <PublishedOpportunities
          searchParams={searchParams}
          pageParam="page"
          pathname={
            section === "offres"
              ? workspacePaths.beneficiaryOpportunities
              : workspacePaths.beneficiaryTraining
          }
          opportunityType={section === "offres" ? "employment" : "training"}
          title={
            section === "offres"
              ? "Les offres d’emploi publiées"
              : "Les formations publiées"
          }
        />
      ) : null}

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

      {section !== "offres" && section !== "formation" ? (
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
                {section === "suivi"
                  ? "Le statut du dossier est synchronisé avec le système d’affectation en développement."
                  : "Cette page présente le parcours prévu sans laisser croire qu’un service non connecté a déjà effectué une action."}
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-4 sm:p-6 sm:pt-4">
            {agentAssignment && section === "suivi" ? (
              <BeneficiaryAssignmentStatusLive
                initialEnabled={agentAssignment.enabled}
                initialAssignment={agentAssignment.assignment}
                initialQueuePosition={agentAssignment.queuePosition}
                initialReviewHistory={agentAssignment.reviewHistory}
              />
            ) : (
              <p
                role="status"
                className="rounded-md border border-[#e4e6df] bg-[#f7f7f3] p-4 text-sm leading-6 text-[#4f5c53]"
              >
                {content.status}
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      {section === "suivi" ? <CandidateInterviewList /> : null}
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
        {section === "suivi" &&
        isFneAssignmentSimulationEnabled() &&
        agentAssignment?.assignment?.reviewDecision !== "approved" ? (
          <span
            aria-disabled="true"
            className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md bg-[#aab5ad] px-5 py-3 text-center text-sm font-semibold text-white sm:w-auto"
          >
            Disponible après validation du dossier
          </span>
        ) : (
          <Link
            href={content.next.href}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#087a49] px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#06663d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
          >
            {content.next.label}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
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
