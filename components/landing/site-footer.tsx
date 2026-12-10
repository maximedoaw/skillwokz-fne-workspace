import Link from "next/link";
import Image from "next/image";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e5e5e0] bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-8 text-sm text-[#62625e] md:flex-row md:items-center md:justify-between md:px-10">
        <div>
          <Link
            href="/"
            aria-label="Accueil FNE"
            className="inline-flex"
          >
            <Image
              src="/logo.jpg"
              alt="FNE"
              width={204}
              height={246}
              className="h-14 w-auto object-contain"
            />
          </Link>
          <p className="mt-1">Une plateforme numérique au service des parcours FNE.</p>
        </div>
        <nav aria-label="Navigation de pied de page" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/parcours-fne" className="hover:text-[#087a49]">
            Parcours FNE
          </Link>
          <Link href="/offres" className="hover:text-[#087a49]">
            Offres
          </Link>
          <Link href="/formation" className="hover:text-[#087a49]">
            Formation
          </Link>
          <Link href="/#faq" className="hover:text-[#087a49]">
            FAQ
          </Link>
        </nav>
      </div>
    </footer>
  );
}
