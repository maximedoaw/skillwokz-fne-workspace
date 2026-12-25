import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageCircle,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { FeatureCard } from "@/components/landing/feature-card";
import { FaqSection } from "@/components/landing/faq-section";
import {
  PublishedOpportunities,
  PublishedOpportunitiesFallback,
} from "@/components/opportunities/published-job-offers";
import type { OfferSearchParams } from "@/components/opportunities/published-job-offers";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

export default function Home({
  searchParams,
}: {
  searchParams: OfferSearchParams;
}) {
  return (
    <>
      <SiteHeader activePage="home" />
      <main className="bg-[#f6f5f2] text-[#111111]">
        <section className="fne-texture-background relative overflow-hidden text-white">
          <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
            <p className="mb-5 text-sm font-semibold tracking-[0.16em] text-[#a6f2c5] uppercase">
              La FNE au service de l’emploi
            </p>
            <h1 className="max-w-[900px] text-4xl leading-tight font-normal tracking-tight md:text-6xl">
              Chaque compétence mérite une vraie opportunité.
            </h1>
            <p className="mt-6 max-w-[760px] text-lg leading-relaxed text-white/85 md:text-xl">
              Une plateforme qui accompagne les chercheurs d’emploi, aide les
              conseillers et rapproche les compétences des formations et des
              offres professionnelles.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button
                render={<Link href="/parcours-fne" />}
                nativeButton={false}
                className="h-12 justify-between rounded-md bg-[#42dc82] px-5 text-base font-medium text-[#082c19] hover:bg-[#6be79d]"
              >
                Découvrir le parcours FNE
                <ArrowRight />
              </Button>
              <Button
                render={<Link href="/offres" />}
                nativeButton={false}
                variant="outline"
                className="h-12 rounded-md border-white/40 bg-white/10 px-5 text-base text-white hover:bg-white/20 hover:text-white"
              >
                Explorer les opportunités
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-12 md:px-10 md:py-16">
          <Suspense fallback={<PublishedOpportunitiesFallback />}>
            <PublishedOpportunities
              searchParams={searchParams}
              pageParam="offersPage"
              pathname="/"
              opportunityType="employment"
              title="Les offres d’emploi publiées"
              description="Parcours les offres proposées par les agents FNE et découvre de nouvelles opportunités professionnelles."
            />
          </Suspense>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
              Un accompagnement coordonné
            </p>
            <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
              Du premier dossier au suivi après l’insertion.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
              La plateforme complète les dispositifs de la FNE avec des outils
              numériques pour simplifier les démarches et mieux suivre chaque
              parcours professionnel.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={FileText}
              title="Un dossier centralisé"
              description="Inscription, informations professionnelles et pièces justificatives réunies dans un même parcours."
            />
            <FeatureCard
              icon={MessageCircle}
              title="Un diagnostic accompagné"
              description="Suzanne aide à recueillir le parcours, les expériences, les compétences et les objectifs."
            />
            <FeatureCard
              icon={ClipboardCheck}
              title="Des compétences mieux évaluées"
              description="Des évaluations et des mises en situation aident à faire ressortir les acquis et les besoins."
            />
            <FeatureCard
              icon={BriefcaseBusiness}
              title="Des pistes adaptées"
              description="Les profils peuvent être rapprochés de métiers, de formations et d’offres d’emploi."
            />
          </div>
        </section>

        <section id="services" className="border-y border-[#e5e5e0] bg-white">
          <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
                Une plateforme pour tout l’écosystème
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
                Un meilleur lien entre les personnes et les services.
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
                Les fonctionnalités sont pensées pour les acteurs qui
                contribuent au parcours d’insertion, avec des accès adaptés à
                leurs rôles.
              </p>
              <Link
                href="/parcours-fne"
                className="mt-7 inline-flex items-center gap-2 font-medium text-[#087a49] underline-offset-4 hover:underline"
              >
                Voir le parcours d’un chercheur d’emploi <ArrowRight size={18} />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FeatureCard
                icon={Users}
                title="Chercheurs d’emploi"
                description="Créer un profil, compléter un dossier, préciser ses objectifs et suivre ses démarches."
              />
              <FeatureCard
                icon={Building2}
                title="Entreprises et recruteurs"
                description="Présenter les besoins en compétences, publier des offres et suivre les recrutements."
              />
              <FeatureCard
                icon={MessageCircle}
                title="Conseillers et agents FNE"
                description="Consulter les dossiers, préparer les entretiens et accompagner l’orientation."
              />
              <FeatureCard
                icon={GraduationCap}
                title="Centres de formation"
                description="Suivre les parcours de formation et transmettre les résultats des apprenants."
              />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
              Une technologie encadrée
            </p>
            <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-5xl">
              L’intelligence artificielle en appui, les décisions aux agents.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-[#5b625e]">
              Les services numériques facilitent l’analyse et le suivi. Les
              alertes automatisées signalent des éléments à vérifier ; elles ne
              constituent ni une preuve de fraude ni une décision de rejet.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={MessageCircle}
              title="Suzanne AI"
              description="Assistant conversationnel et vocal pour les entretiens, l’accompagnement et l’assistance aux conseillers."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="Contrôles et vérifications"
              description="Les contrôles de cohérence et d’identité peuvent faire remonter des situations à examiner par un agent habilité."
            />
            <FeatureCard
              icon={ClipboardCheck}
              title="Évaluation et pilotage"
              description="Des rapports et indicateurs aident au suivi des compétences, des formations et des résultats d’insertion."
            />
          </div>
        </section>

        <FaqSection />

        <section className="fne-texture-background text-white">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-7 px-5 py-14 md:flex-row md:items-center md:justify-between md:px-10 md:py-20">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-normal tracking-tight md:text-4xl">
                Prêt à découvrir le parcours FNE ?
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-white/75">
                Découvre comment un dossier, un diagnostic et un accompagnement
                peuvent se rejoindre dans un même parcours.
              </p>
            </div>
            <Button
              render={<Link href="/parcours-fne" />}
              nativeButton={false}
              className="h-12 shrink-0 rounded-md bg-[#42dc82] px-5 font-medium text-[#082c19] hover:bg-[#6be79d]"
            >
              Voir le parcours FNE <ArrowRight />
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
