import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ClipboardCheck, GraduationCap, Users } from "lucide-react";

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
  title: "Formation et orientation | FNE",
  description:
    "Découvrez comment la plateforme FNE aide à orienter les chercheurs d’emploi vers des formations adaptées et à en suivre les résultats.",
};

export default function TrainingPage({
  searchParams,
}: {
  searchParams: OfferSearchParams;
}) {
  return (
    <>
      <SiteHeader activePage="formation" />
      <main className="bg-[#f6f5f2] text-[#111111]">
        <section className="fne-texture-background text-white">
          <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#8ce9b2] uppercase">
              Formation et progression
            </p>
            <h1 className="mt-4 max-w-4xl text-4xl leading-tight font-normal tracking-tight md:text-6xl">
              Une formation choisie en fonction de ton projet.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/75 md:text-xl">
              Le diagnostic et l’évaluation des compétences aident à repérer
              les acquis, les besoins de progression et les pistes de formation
              qui peuvent correspondre à tes objectifs.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                render={<Link href="/parcours-fne" />}
                nativeButton={false}
                className="h-12 rounded-md bg-[#42dc82] px-5 font-medium text-[#082c19] hover:bg-[#6be79d]"
              >
                Découvrir le parcours FNE <ArrowRight />
              </Button>
              <Button
                render={<Link href="/offres" />}
                nativeButton={false}
                variant="outline"
                className="h-12 rounded-md border-white/40 bg-transparent px-5 text-white hover:bg-white/10 hover:text-white"
              >
                Explorer les offres
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-12 md:px-10 md:py-16">
          <Suspense
            fallback={<PublishedOpportunitiesFallback type="training" />}
          >
            <PublishedOpportunities
              searchParams={searchParams}
              pageParam="page"
              pathname="/formation"
              opportunityType="training"
              title="Les formations proposées"
              description="Consulte les formations publiées par les agents FNE et inscris-toi directement depuis la plateforme."
            />
          </Suspense>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
              Pour les chercheurs d’emploi
            </p>
            <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
              Faire le point, choisir une direction, mesurer la progression.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
              Un diagnostic peut éclairer les compétences déjà maîtrisées et
              les écarts à travailler. Ces éléments servent à orienter les
              propositions et à accompagner les étapes suivantes.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={ClipboardCheck}
              title="Identifier les acquis et les besoins"
              description="Tests, exercices pratiques et entretiens contribuent à évaluer les compétences."
            />
            <FeatureCard
              icon={GraduationCap}
              title="Explorer des pistes de formation"
              description="Les recommandations peuvent tenir compte du profil, des compétences et du projet professionnel."
            />
            <FeatureCard
              icon={ArrowRight}
              title="Suivre l’après-formation"
              description="Les parcours peuvent inclure le suivi des résultats, des certifications et de la situation professionnelle."
            />
          </div>
        </section>

        <section className="border-y border-[#e5e5e0] bg-white">
          <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
                Pour les centres et les équipes FNE
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
                Mieux suivre les parcours et leurs résultats.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
                Les centres de formation peuvent suivre les apprenants et
                remonter leurs résultats. Les conseillers et responsables FNE
                disposent d’éléments de suivi pour accompagner les bénéficiaires
                et piloter les programmes.
              </p>
            </div>
            <FeatureCard
              icon={Users}
              title="Un suivi partagé selon les rôles"
              description="Les informations utiles au suivi sont accessibles selon les permissions des utilisateurs concernés."
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
