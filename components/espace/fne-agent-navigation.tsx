"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  FolderOpen,
  House,
  ListChecks,
  Menu,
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
        className="rounded-sm px-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#42dc82]"
      >
        <span className="block text-3xl font-semibold tracking-tight">
          Skill<span className="text-[#42dc82]">Wokz</span>
        </span>
        <span className="mt-2 block text-sm text-[#a6e8be]">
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

      <div className="mt-auto rounded-md border border-[#2b6948] bg-[#0b4a2d] p-3">
        <p className="truncate text-sm font-semibold">{userName}</p>
        <p className="mt-1 text-xs leading-5 text-[#b8e9c9]">{agency}</p>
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
          <SheetTitle className="text-2xl font-semibold tracking-tight text-white">
            Skill<span className="text-[#42dc82]">Wokz</span>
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

        <div className="mt-auto border-t border-[#2b6948] p-5">
          <p className="truncate text-sm font-semibold">{userName}</p>
          <p className="mt-1 text-xs leading-5 text-[#b8e9c9]">{agency}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function FneAgentMobileHeader({
  firstName,
  userName,
  agency,
}: {
  firstName: string;
  userName: string;
  agency: string;
}) {
  const initials = firstName.slice(0, 1).toLocaleUpperCase("fr") || "F";

  return (
    <header className="bg-gradient-to-br from-[#07542e] via-[#087a49] to-[#1ca558] px-5 pb-6 pt-5 text-white lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <FneAgentMobileNavigation userName={userName} agency={agency} />
          <p className="truncate text-xl font-semibold tracking-tight">
            SkillWokz{" "}
            <span className="rounded bg-[#42dc82] px-1.5 py-0.5 text-sm text-[#082c19]">
              FNE
            </span>
          </p>
        </div>
        <span
          aria-label={`Profil de ${firstName}`}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-sm font-semibold text-[#12502f]"
        >
          {initials}
        </span>
      </div>
      <p className="mt-5 text-2xl font-semibold">Bonjour {firstName}</p>
      <p className="mt-1 text-sm text-[#d3f5df]">Espace agent FNE · {agency}</p>
    </header>
  );
}

