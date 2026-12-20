import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

const steps = [
  {
    title: "Ton dossier",
    description: "Pré-rempli avec les informations de ton profil.",
    detail: "Prévoir une pièce d’identité.",
  },
  {
    title: "Diagnostic avec suzanne",
    description: "Un entretien par audio, texte ou visioconférence.",
    detail: "Parcours, compétences, expériences et objectifs.",
  },
  {
    title: "Validation par ton agent FNE",
    description: "Ton dossier et ton diagnostic sont examinés.",
    detail: "Un complément peut être demandé si nécessaire.",
  },
  {
    title: "Propositions",
    description: "Des pistes de formation, d’emploi ou de carrière.",
    detail: "Les propositions sont à examiner avec ton conseiller.",
  },
  {
    title: "Suivi jusqu’à l’insertion",
    description: "Les étapes de ton parcours sont suivies dans le temps.",
    detail: "Formation, candidature, évaluation et situation professionnelle.",
  },
];

export const metadata = {
  title: "Mon parcours FNE",
  description:
    "Découvre les étapes du parcours d’accompagnement FNE, de la constitution du dossier au suivi de l’insertion.",
};

export default function FneJourneyPage() {
  return (
    <>
      <SiteHeader activePage="parcours" />
      <main className="min-h-screen bg-[#f6f5f2] text-[#111111]">
        <section className="fne-texture-background text-white">
          <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#8ce9b2] uppercase">
              Programme FNE
            </p>
            <h1 className="mt-4 max-w-4xl text-4xl leading-tight font-normal tracking-tight md:text-6xl">
              Être accompagné par le Fonds National de l’Emploi.
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/75 md:text-xl">
              Un parcours numérique pour préparer ton dossier, faire le point
              sur tes compétences et avancer avec l’accompagnement de ton agent
              FNE.
            </p>
            <Button
              render={<Link href="#etapes" />}
              nativeButton={false}
              className="mt-8 h-12 rounded-md bg-[#42dc82] px-5 font-medium text-[#082c19] hover:bg-[#6be79d]"
            >
              Voir les étapes <ArrowRight />
            </Button>
          </div>
        </section>

        <section
          id="etapes"
          className="mx-auto grid max-w-[1320px] gap-8 px-5 py-14 md:px-10 md:py-20 lg:grid-cols-[0.8fr_1.2fr]"
        >
          <div>
            <p className="text-sm font-semibold tracking-[0.14em] text-[#07834b] uppercase">
              De l’inscription au suivi
            </p>
            <h2 className="mt-3 text-3xl leading-tight font-normal tracking-tight md:text-4xl">
              Cinq étapes pour construire la suite.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#5b625e] md:text-lg">
              Le parcours aide à centraliser les démarches et à partager les
              informations nécessaires avec les équipes qui t’accompagnent.
              Ton agent reste ton interlocuteur pour les décisions et les
              étapes administratives.
            </p>

            <Card className="mt-7 gap-4 rounded-xl border-[#e4e6e2] bg-white p-5 ring-0 md:p-6">
              <span className="flex size-11 items-center justify-center rounded-lg bg-[#e7f8ee] text-[#087a49]">
                <FileText aria-hidden="true" size={22} />
              </span>
              <div>
                <h3 className="font-medium">Prépare les pièces utiles</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#5b625e]">
                  Les éléments de ton profil peuvent préremplir une partie du
                  dossier. Un agent peut te demander un complément si une
                  information doit être vérifiée.
                </p>
              </div>
            </Card>
          </div>

          <Card className="gap-0 rounded-xl border-[#d9d9d5] bg-white py-0 ring-0">
            <ol>
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className={`flex gap-4 border-b border-[#eeeeeb] px-5 py-5 last:border-0 md:gap-6 md:px-7 ${
                    index === 0 ? "bg-[#e7f8ee]" : ""
                  }`}
                >
                  <span
                    className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-medium ${
                      index === 0
                        ? "bg-[#42dc82] text-[#082c19]"
                        : "border border-[#d9d9d5] bg-white text-[#111111]"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-medium md:text-lg">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#5b625e] md:text-base">
                      {step.description}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#087a49]">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </section>

        <section className="border-y border-[#e5e5e0] bg-white">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-12 md:flex-row md:items-center md:justify-between md:px-10 md:py-16">
            <div>
              <h2 className="text-2xl font-normal md:text-3xl">
                Une formation ou une offre t’intéresse ?
              </h2>
              <p className="mt-2 text-[#5b625e]">
                Explore les pistes d’emploi et de formation présentées par la
                plateforme.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                render={<Link href="/offres" />}
                nativeButton={false}
                variant="outline"
                className="h-11 rounded-md border-[#cfd4cf] px-4"
              >
                Voir les offres
              </Button>
              <Button
                render={<Link href="/formation" />}
                nativeButton={false}
                className="h-11 rounded-md bg-[#42dc82] px-4 font-medium text-[#082c19] hover:bg-[#6be79d]"
              >
                Voir les formations
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
