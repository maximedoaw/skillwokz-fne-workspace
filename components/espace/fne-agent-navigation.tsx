"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  FolderOpen,
  House,
  ListChecks,
} from "lucide-react";

import { workspacePaths } from "@/lib/routes";

const navigationItems = [
  {
    label: "Tableau de bord",
    shortLabel: "Accueil",
    href: workspacePaths.fneAgent,
    Icon: House,
  },
  {
    label: "À valider",
    shortLabel: "À valider",
    href: `${workspacePaths.fneAgent}/validation`,
    Icon: ListChecks,
  },
  {
    label: "Mes dossiers",
    shortLabel: "Dossiers",
    href: `${workspacePaths.fneAgent}/dossiers`,
    Icon: FolderOpen,
  },
  {
    label: "Offres et formations",
    shortLabel: "Offres",
    href: `${workspacePaths.fneAgent}/offres`,
    Icon: BriefcaseBusiness,
  },
  {
    label: "Tableau d’impact",
    shortLabel: "Impact",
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

export function FneAgentMobileNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation mobile de l’espace agent FNE"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#d8ded8] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(20,40,25,0.08)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {navigationItems.map(({ shortLabel, href, Icon }) => {
          const isActive =
            pathname === href || (href !== workspacePaths.fneAgent && pathname.startsWith(`${href}/`));

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-1 border-t-2 px-1 text-[11px] leading-4 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#16854d] ${
                  isActive
                    ? "border-[#42dc82] font-semibold text-[#14261a]"
                    : "border-transparent text-[#606b63]"
                }`}
              >
                <Icon size={21} aria-hidden="true" />
                <span className="truncate">{shortLabel}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function FneAgentMobileHeader({
  firstName,
  agency,
}: {
  firstName: string;
  agency: string;
}) {
  const initials = firstName.slice(0, 1).toLocaleUpperCase("fr") || "F";

  return (
    <header className="bg-gradient-to-br from-[#07542e] via-[#087a49] to-[#1ca558] px-5 pb-6 pt-5 text-white lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xl font-semibold tracking-tight">
          SkillWokz <span className="rounded bg-[#42dc82] px-1.5 py-0.5 text-sm text-[#082c19]">FNE</span>
        </p>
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

