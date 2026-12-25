import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BriefcaseBusiness, Building2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FeatureCard } from "@/components/landing/feature-card";
import {
  PublishedOpportunities,
  PublishedOpportunitiesFallback,
} from "@/components/opportunities/published-job-offers";
import type { OfferSearchParams } from "@/components/opportunities/published-job-offers";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

export const metadata = {
  title: "Offres d’emploi | FNE",
  description:
    "Découvrez comment la plateforme FNE rapproche les compétences des chercheurs d’emploi des besoins des recruteurs.",
};

export default function OffersPage({
  searchParams,
}: {
  searchParams: OfferSearchParams;
}) {
  return (
    <>
      <SiteHeader activePage="offres" />
      <main className="bg-[#f6f5f2] text-[#111111]">
        <section className="fne-texture-background text-white">
          <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#8ce9b2] uppercase">
              Emploi et mise en relation
            </p>
            <h1 className="mt-4 max-w-4xl text-4xl leading-tight font-normal tracking-tight md:text-6xl">
              Des compétences mieux reliées aux besoins des recruteurs.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/75 md:text-xl">
              Les outils de mise en relation rapprochent les profils, les
              métiers et les offres d’emploi, tout en donnant aux recruteurs
              des outils de suivi des candidatures.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                render={<Link href="/parcours-fne" />}
                nativeButton={false}
                className="h-12 rounded-md bg-[#42dc82] px-5 font-medium text-[#082c19] hover:bg-[#6be79d]"
              >
                Comprendre le parcours FNE <ArrowRight />
              </Button>
              <Button
                render={<Link href="/formation" />}
                nativeButton={false}
                variant="outline"
                className="h-12 rounded-md border-white/40 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"
              >
                Voir aussi les formations
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-12 md:px-10 md:py-16">
          <Suspense fallback={<PublishedOpportunitiesFallback />}>
            <PublishedOpportunities
              searchParams={searchParams}
              pageParam="page"
              pathname="/offres"
              opportunityType="employment"
              title="Toutes les offres d’emploi"
              description="Les offres publiées par les agents FNE, classées de la plus récente à la plus ancienne."
            />
          </Suspense>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
              Pour les chercheurs d’emploi
            </p>
            <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
              Des pistes liées à ton profil, pas seulement à un intitulé.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
              Les compétences, les expériences et les objectifs professionnels
              peuvent aider à explorer des métiers et des offres pertinents.
              Les opportunités proposées restent à examiner avec ton conseiller.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={Users}
              title="Un profil professionnel"
              description="Un dossier structuré aide à rendre visibles les compétences, l’expérience et les objectifs."
            />
            <FeatureCard
              icon={BriefcaseBusiness}
              title="Un rapprochement par compétences"
              description="Les outils de mise en relation comparent les profils et les besoins exprimés dans les offres."
            />
            <FeatureCard
              icon={ArrowRight}
              title="Un parcours suivi"
              description="Les candidatures et les étapes de mise en relation peuvent être suivies par les équipes concernées."
            />
          </div>
        </section>

        <section id="recruteurs" className="border-y border-[#e5e5e0] bg-white">
          <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
                Pour les entreprises et recruteurs
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
                Présenter vos besoins et trouver des profils pertinents.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
                L’espace entreprise est conçu pour créer un profil, publier des
                offres, rechercher des candidats et suivre les recrutements.
                Les mises en relation dépendent des besoins et des profils
                disponibles.
              </p>
              <Link
                href="/#faq"
                className="mt-7 inline-flex items-center gap-2 font-medium text-[#087a49] underline-offset-4 hover:underline"
              >
                En savoir plus sur la plateforme <ArrowRight size={18} />
              </Link>
            </div>
            <FeatureCard
              icon={Building2}
              title="Une gestion des opportunités"
              description="Centraliser les offres, préciser les compétences recherchées et garder une vue sur les candidatures et les recrutements."
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
