"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  FolderOpen,
  House,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient } from "@/lib/auth-client";
import { workspacePaths } from "@/lib/routes";

const navigationItems = [
  {
    label: "Tableau de bord",
    href: workspacePaths.fneAgent,
    Icon: House,
  },
  {
    label: "À valider",
    href: `${workspacePaths.fneAgent}/validation`,
    Icon: ListChecks,
  },
  {
    label: "Mes dossiers",
    href: `${workspacePaths.fneAgent}/dossiers`,
    Icon: FolderOpen,
  },
  {
    label: "Vivier de talents",
    href: `${workspacePaths.fneAgent}/vivier-talents`,
    Icon: Users,
  },
  {
    label: "Offres et formations",
    href: `${workspacePaths.fneAgent}/offres`,
    Icon: BriefcaseBusiness,
  },
  {
    label: "Tableau d’impact",
    href: `${workspacePaths.fneAgent}/impact`,
    Icon: ChartNoAxesColumnIncreasing,
  },
] as const;

export function FneAgentDesktopNavigation({
  userName,
  agency,
}: {
  userName: string;
  agency: string;
}) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen min-h-[38rem] flex-col bg-[#063e24] px-4 py-6 text-white lg:flex">
      <Link
        href={workspacePaths.fneAgent}
        aria-label="SkillWokz FNE, tableau de bord"
        className="flex items-center gap-3 rounded-sm px-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#42dc82]"
      >
        <Image
          src="/logo.png"
          alt="SkillWokz"
          width={50}
          height={62}
          className="h-[3.875rem] w-[3.125rem] object-contain"
        />
        <span className="text-sm leading-5 text-[#a6e8be]">
          Espace partenaire FNE
        </span>
      </Link>

      <nav
        aria-label="Navigation de l’espace agent FNE"
        className="mt-10 space-y-1"
      >
        {navigationItems.map(({ label, href, Icon }) => {
          const isActive =
            pathname === href || (href !== workspacePaths.fneAgent && pathname.startsWith(`${href}/`));

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-md px-3 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#42dc82] ${
                isActive
                  ? "bg-[#145b36] font-semibold text-white"
                  : "text-[#d1f1dc] hover:bg-[#104e2f] hover:text-white"
              }`}
            >
              <Icon size={19} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 rounded-md border border-[#2b6948] bg-[#0b4a2d] p-3">
        <div>
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="mt-1 truncate text-xs leading-5 text-[#b8e9c9]">
            {agency}
          </p>
        </div>
        <AgentSidebarActions />
      </div>
    </aside>
  );
}

export function FneAgentMobileNavigation({
  userName,
  agency,
}: {
  userName: string;
  agency: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        type="button"
        aria-label="Ouvrir la navigation"
        className="grid size-11 shrink-0 place-items-center rounded-md text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b9f4cc] lg:hidden"
      >
        <Menu size={23} aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-[min(19rem,85vw)] border-r-0 bg-[#063e24] p-0 text-white"
      >
        <SheetHeader className="relative border-b border-[#2b6948] px-6 pb-5 pt-7 text-left">
          <SheetClose
            aria-label="Fermer la navigation"
            className="absolute right-4 top-4 grid size-9 place-items-center rounded-md text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b9f4cc]"
          >
            <X size={19} aria-hidden="true" />
          </SheetClose>
          <SheetTitle className="flex items-center gap-3 text-base font-semibold tracking-tight text-white">
            <Image
              src="/logo.png"
              alt=""
              width={40}
              height={50}
              className="h-[3.125rem] w-10 object-contain"
            />
            SkillWokz
          </SheetTitle>
          <SheetDescription className="text-[#a6e8be]">
            Espace partenaire FNE
          </SheetDescription>
        </SheetHeader>

        <nav
          aria-label="Navigation de l’espace agent FNE"
          className="flex-1 space-y-1 px-4 py-5"
        >
          {navigationItems.map(({ label, href, Icon }) => {
            const isActive =
              pathname === href ||
              (href !== workspacePaths.fneAgent &&
                pathname.startsWith(`${href}/`));

            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`flex min-h-12 items-center gap-3 rounded-md px-3 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#42dc82] ${
                  isActive
                    ? "bg-[#145b36] font-semibold text-white"
                    : "text-[#d1f1dc] hover:bg-[#104e2f] hover:text-white"
                }`}
              >
                <Icon size={19} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t border-[#2b6948] p-5">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="mt-1 text-xs leading-5 text-[#b8e9c9]">{agency}</p>
          <AgentSidebarActions onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function FneAgentMobileHeader({
  userName,
  agency,
}: {
  userName: string;
  agency: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#2b6948] bg-[#087a49] px-4 py-2.5 text-white shadow-md lg:hidden">
      <div className="flex min-h-11 items-center gap-3">
        <FneAgentMobileNavigation userName={userName} agency={agency} />
        <Image
          src="/logo.png"
          alt="SkillWokz"
          width={34}
          height={42}
          className="h-10 w-[2.125rem] object-contain"
        />
      </div>
    </header>
  );
}

function AgentSidebarActions({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (isSigningOut) {
      return;
    }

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
    <div className="space-y-1 border-t border-[#2b6948] pt-3">
      <Link
        href={workspacePaths.fneAgentSettings}
        onClick={onNavigate}
        aria-current={
          pathname === workspacePaths.fneAgentSettings ? "page" : undefined
        }
        className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-[#d1f1dc] transition-colors hover:bg-[#104e2f] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#42dc82]"
      >
        <Settings size={18} aria-hidden="true" />
        Paramètres
      </Link>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={isSigningOut}
        className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-medium text-[#d1f1dc] transition-colors hover:bg-[#104e2f] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#42dc82] disabled:cursor-wait disabled:opacity-60"
      >
        <LogOut size={18} aria-hidden="true" />
        {isSigningOut ? "Déconnexion…" : "Se déconnecter"}
      </button>
      {error ? (
        <p role="alert" className="px-3 pt-1 text-xs leading-5 text-[#ffd2cd]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FneAgentDesktopHeader({
  firstName,
  agency,
}: {
  firstName: string;
  agency: string;
}) {
  const pathname = usePathname();
  const basePath = workspacePaths.fneAgent;
  const backHref =
    pathname.startsWith(`${basePath}/dossiers/`)
      ? `${basePath}/dossiers`
      : pathname.startsWith(`${basePath}/validation/`)
        ? `${basePath}/validation`
        : basePath;

  return (
    <div className="hidden min-h-8 items-center gap-4 lg:flex">
      {pathname !== basePath ? (
        <Link
          href={backHref}
          className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-md px-2 text-sm font-medium text-[#087a49] transition-colors hover:bg-[#eaf3ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Retour
        </Link>
      ) : null}
      <p className="text-sm text-[#626b64]">
        Bonjour {firstName} · {agency}
      </p>
    </div>
  );
}

