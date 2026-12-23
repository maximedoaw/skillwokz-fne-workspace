"use client";

import Image from "next/image";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSelectedLayoutSegment,
} from "next/navigation";
import { Check, LogOut, Menu, X } from "lucide-react";
import { Suspense, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { workspacePaths } from "@/lib/routes";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DiagnosticTransitionLink } from "@/components/espace/diagnostic-transition-link";

const journeySteps = [
  {
    id: null,
    title: "Mon dossier",
    description: "Profil, CV et identité",
    href: workspacePaths.beneficiary,
  },
  {
    id: "diagnostic",
    title: "Diagnostic avec Suzanne",
    description: "Compétences et objectifs",
    href: workspacePaths.beneficiaryDiagnostic,
  },
  {
    id: "suivi",
    title: "Suivi",
    description: "Revue et progression du dossier",
    href: workspacePaths.beneficiaryFollowUp,
  },
  {
    id: "propositions",
    title: "Propositions",
    description: "Emploi et formation après validation",
    href: workspacePaths.beneficiaryProposals,
  },
] as const;

const workspaceLinks = [
  { label: "Mon espace", href: workspacePaths.beneficiary },
  { label: "Offres", href: workspacePaths.beneficiaryOpportunities },
  { label: "Formations", href: workspacePaths.beneficiaryTraining },
] as const;

export function WorkspaceHeader({ userName }: { userName: string }) {
  return (
    <Suspense fallback={<WorkspaceHeaderFallback />}>
      <WorkspaceHeaderContent userName={userName} />
    </Suspense>
  );
}

function WorkspaceHeaderContent({ userName }: { userName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const isDiagnosticPage = pathname === workspacePaths.beneficiaryDiagnostic;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setIsSigningOut(true);
    setError("");

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(result.error.message ?? "La déconnexion a échoué.");
        return;
      }

      router.replace("/connexion");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "La déconnexion a échoué.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header
      className={`sticky top-0 z-30 border-b border-[#e2e8e3] bg-white/95 backdrop-blur ${
        isDiagnosticPage ? "hidden lg:block" : ""
      }`}
    >
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={workspacePaths.beneficiary}
          aria-label="FNE, mon dossier"
          className="flex shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16854d]"
        >
          <Image
            src="/logo.png"
            alt="FNE"
            width={203}
            height={250}
            priority
            className="h-10 w-auto object-contain sm:h-12"
          />
        </Link>

        <nav
          aria-label="Navigation de l’espace bénéficiaire"
          className="hidden min-w-0 flex-1 items-center justify-center gap-2 md:flex"
        >
          {workspaceLinks.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#42dc82] text-[#082c19]"
                    : "text-[#36443b] hover:bg-[#f1f8f3] hover:text-[#087a49]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden max-w-36 truncate text-sm text-[#526258] lg:inline">
            {userName}
          </span>
          <button
            type="button"
            aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={isMenuOpen}
            aria-controls="workspace-mobile-menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="inline-flex size-10 items-center justify-center rounded-md border border-[#d8e2da] text-[#31513d] transition-colors hover:bg-[#f0f7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] md:hidden"
          >
            {isMenuOpen ? (
              <X size={19} aria-hidden="true" />
            ) : (
              <Menu size={19} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label={
              isSigningOut ? "Déconnexion en cours" : "Se déconnecter"
            }
            onClick={() => void signOut()}
            disabled={isSigningOut}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#d8e2da] px-3 text-sm font-medium text-[#31513d] transition-colors hover:bg-[#f0f7f2] disabled:cursor-wait disabled:opacity-60"
          >
            <LogOut size={16} aria-hidden="true" />
            <span className="hidden sm:inline">
              {isSigningOut ? "Déconnexion…" : "Quitter"}
            </span>
          </button>
        </div>
      </div>
      <nav
        id="workspace-mobile-menu"
        aria-label="Navigation mobile de l’espace bénéficiaire"
        hidden={!isMenuOpen}
        className="border-t border-[#e2e8e3] bg-white p-3 shadow-sm md:hidden"
      >
        <ul className="mx-auto flex max-w-7xl flex-col gap-1">
          {workspaceLinks.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#42dc82] text-[#082c19]"
                      : "text-[#36443b] hover:bg-[#f1f8f3] hover:text-[#087a49]"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {error && (
        <p
          className="mx-auto max-w-7xl px-4 pb-2 text-xs text-[#a62920] sm:px-6 lg:px-8"
          role="alert"
        >
          {error}
        </p>
      )}
    </header>
  );
}

export function WorkspaceStepper({
  proposalsUnlocked,
}: {
  proposalsUnlocked: boolean;
}) {
  const segment = useSelectedLayoutSegment();
  const currentSegment =
    segment === "offres" || segment === "formation"
      ? "propositions"
      : segment === "verifications"
        ? null
        : segment;
  const currentIndex = journeySteps.findIndex(
    (step) => step.id === currentSegment,
  );

  return (
    <nav aria-label="Étapes de mon parcours FNE">
      <ol className="flex gap-2 overflow-x-auto p-3 lg:flex-col lg:gap-0 lg:overflow-visible lg:p-0">
        {journeySteps.map((step, index) => {
          const isCurrent = currentSegment === step.id;
          const isComplete = currentIndex > index;
          const linkClassName = `flex min-h-12 min-w-44 items-center gap-3 rounded-md px-3 py-3 transition-colors lg:min-w-0 lg:rounded-none lg:px-4 ${
            isCurrent
              ? "bg-[#42dc82] text-[#082c19]"
              : "text-[#455149] hover:bg-[#f1f8f3] hover:text-[#087a49]"
          }`;
          const linkContents = (
            <>
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ${
                  isCurrent
                    ? "border-[#082c19] bg-[#082c19] text-white"
                    : isComplete
                      ? "border-[#16854d] bg-[#edfaf1] text-[#087a49]"
                      : "border-[#cfd8d0] bg-white text-[#4d5a50]"
                }`}
              >
                {isComplete ? (
                  <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{step.title}</span>
                <span
                  className={`mt-0.5 hidden text-xs leading-4 lg:block ${
                    isCurrent ? "text-[#16452b]/80" : "text-[#778079]"
                  }`}
                >
                  {step.description}
                </span>
              </span>
            </>
          );
          const linkAccessibility = {
            "aria-current": isCurrent ? ("step" as const) : undefined,
            "aria-label": `${index + 1}. ${step.title}, ${
              isCurrent
                ? "étape en cours"
                : isComplete
                  ? "étape déjà passée"
                  : "étape à venir"
            }`,
          };

          return (
            <li key={step.title} className="shrink-0 lg:shrink">
              {step.id === "propositions" && !proposalsUnlocked ? (
                <span
                  aria-disabled="true"
                  aria-label={`${index + 1}. ${step.title}, accessible après validation du dossier`}
                  className={`${linkClassName} cursor-not-allowed opacity-55`}
                >
                  {linkContents}
                </span>
              ) : step.id === "diagnostic" ? (
                <DiagnosticTransitionLink
                  href={step.href}
                  {...linkAccessibility}
                  className={linkClassName}
                >
                  {linkContents}
                </DiagnosticTransitionLink>
              ) : (
                <Link
                  href={step.href}
                  {...linkAccessibility}
                  className={linkClassName}
                >
                  {linkContents}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function WorkspaceStepperCard({
  proposalsUnlocked,
}: {
  proposalsUnlocked: boolean;
}) {
  return (
    <Suspense fallback={<WorkspaceStepperFallback />}>
      <WorkspaceStepperCardContent proposalsUnlocked={proposalsUnlocked} />
    </Suspense>
  );
}

function WorkspaceStepperCardContent({
  proposalsUnlocked,
}: {
  proposalsUnlocked: boolean;
}) {
  const segment = useSelectedLayoutSegment();
  const isDiagnosticPage = segment === "diagnostic";

  return (
    <Card
      className={`gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0 ${
        isDiagnosticPage ? "hidden lg:block" : ""
      }`}
    >
      <CardHeader className="hidden border-b border-[#e8ece8] px-4 py-4 lg:grid">
        <CardTitle className="text-xs font-semibold tracking-[0.12em] text-[#626b64] uppercase">
          Mon parcours FNE
        </CardTitle>
      </CardHeader>
      <WorkspaceStepper proposalsUnlocked={proposalsUnlocked} />
    </Card>
  );
}

function WorkspaceHeaderFallback() {
  return <header className="h-16 border-b border-[#e2e8e3] bg-white" />;
}

function WorkspaceStepperFallback() {
  return (
    <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
      <div className="h-16 animate-pulse rounded-lg bg-[#f1f8f3] lg:h-64" />
    </Card>
  );
}
