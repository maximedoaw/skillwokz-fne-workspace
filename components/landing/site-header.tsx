import Link from "next/link";
import Image from "next/image";
import { Menu } from "lucide-react";

const navigation = [
  { key: "home", label: "Accueil", href: "/" },
  { key: "parcours", label: "Mon parcours FNE", href: "/parcours-fne" },
  { key: "offres", label: "Offres", href: "/offres" },
  { key: "formation", label: "Formation", href: "/formation" },
] as const;

export type ActivePage = (typeof navigation)[number]["key"];

export function SiteHeader({ activePage }: { activePage: ActivePage }) {
  return (
    <header className="relative z-20 border-b border-[#d8d8d4] bg-white">
      <div className="mx-auto flex h-[72px] max-w-[2280px] items-center justify-between px-5 md:h-[110px] md:w-[88.8%] md:px-0">
        <Link
          href="/"
          aria-label="Accueil FNE"
          className="flex shrink-0 items-center"
        >
          <Image
            src="/logo.png"
            alt="FNE"
            width={204}
            height={246}
            className="h-12 w-auto object-contain md:h-16"
          />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-2 text-[18px] xl:flex xl:text-[22px]"
        >
          {navigation.map((item) => {
            const isActive = item.key === activePage;

            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-sm px-4 py-4 whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[#42dc82] text-[#082c19]"
                    : "hover:bg-[#f2f2ef]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 xl:flex">
            <Link
              href="/connexion"
              className="inline-flex h-11 items-center justify-center rounded-md border border-[#d8d8d4] px-4 text-sm font-medium text-[#082c19] transition-colors hover:bg-[#f5f4f1]"
            >
              Se connecter
            </Link>
            <Link
              href="/inscription"
              className="inline-flex h-11 items-center justify-center rounded-md bg-[#42dc82] px-4 text-sm font-medium text-[#082c19] transition-colors hover:bg-[#6be79d]"
            >
              S’inscrire
            </Link>
          </div>

          <details className="relative xl:hidden">
            <summary
              aria-label="Ouvrir la navigation"
              className="flex size-10 cursor-pointer list-none items-center justify-center rounded-md border border-[#d8d8d4] bg-white text-[#111111] transition-colors hover:bg-[#f5f4f1] [&::-webkit-details-marker]:hidden"
            >
              <Menu aria-hidden="true" size={20} />
            </summary>
            <nav
              aria-label="Navigation principale"
              className="absolute right-0 top-[calc(100%+12px)] flex min-w-[230px] flex-col gap-1 rounded-xl border border-[#e2e2de] bg-white p-2 text-sm shadow-lg"
            >
              {navigation.map((item) => {
                const isActive = item.key === activePage;

                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-md px-3 py-3 ${
                      isActive
                        ? "bg-[#e7f8ee] font-semibold text-[#087a49]"
                        : "hover:bg-[#f5f4f1]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="my-1 border-t border-[#e2e2de]" />
              <Link
                href="/connexion"
                className="rounded-md px-3 py-3 hover:bg-[#f5f4f1]"
              >
                Se connecter
              </Link>
              <Link
                href="/inscription"
                className="rounded-md bg-[#42dc82] px-3 py-3 font-medium text-[#082c19] hover:bg-[#6be79d]"
              >
                S’inscrire
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
