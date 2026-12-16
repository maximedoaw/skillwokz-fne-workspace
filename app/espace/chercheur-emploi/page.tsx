import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ClipboardList,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingProfile } from "@/lib/db/schema";
import {
  isOnboardingComplete,
  type BeneficiarySituation,
} from "@/lib/onboarding";

export const metadata: Metadata = {
  title: "Mon parcours chercheur d’emploi — FNE",
  description:
    "Découvre les prochaines étapes de ton accompagnement professionnel avec la FNE.",
};

const situationLabels: Record<BeneficiarySituation, string> = {
  young_graduate: "Étudiant ou jeune diplômé",
  first_job: "Primo-demandeur d’emploi",
  job_seeker: "En recherche d’emploi",
  career_change: "En reconversion professionnelle",
  experienced_professional: "Cadre ou technicien supérieur",
  returning_diaspora: "De retour de l’étranger",
  rural_job_seeker: "Projet professionnel en milieu rural",
  adapted_support: "Accompagnement spécifique",
};

const journeySteps = [
  {
    title: "Préparer ton dossier professionnel",
    description:
      "Rassembler les informations sur ton parcours, tes expériences et tes compétences. Le dépôt de CV et de justificatifs sera proposé lorsque le stockage sécurisé sera disponible.",
    Icon: FileText,
  },
  {
    title: "Vérifier les informations utiles",
    description:
      "Les contrôles d’identité ou de cohérence peuvent aider à sécuriser le dossier. Toute anomalie signalée doit être examinée par un agent habilité.",
    Icon: ShieldCheck,
  },
  {
    title: "Faire le point sur tes compétences",
    description:
      "Un entretien avec Suzan AI et, selon tes besoins, des évaluations peuvent aider à mieux décrire ton expérience et tes objectifs.",
    Icon: MessageCircle,
  },
  {
    title: "Explorer les pistes adaptées",
    description:
      "Ton profil pourra servir à explorer des métiers, des formations et des offres, avec un accompagnement de la FNE.",
    Icon: GraduationCap,
  },
];

export default async function BeneficiaryWorkspacePage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/connexion");
  }

  const [profile] = await db
    .select({
      data: onboardingProfile.data,
      completedAt: onboardingProfile.completedAt,
    })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (
    !profile?.completedAt ||
    profile.data.profileType !== "beneficiary" ||
    !isOnboardingComplete(profile.data)
  ) {
    redirect("/onboarding");
  }

  const draft = profile.data;
  const firstName = draft.firstName?.trim() || session.user.name;
  const targetRole =
    draft.targetRole === "Autre" ? draft.customTargetRole : draft.targetRole;
  const goal = draft.goal === "Autre" ? draft.customGoal : draft.goal;
  const languageLabel = draft.language === "en" ? "English" : "Français";

  return (
    <main className="min-h-screen bg-[#f5f4f1] text-[#17231b]">
      <header className="border-b border-[#e2e8e3] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16854d]"
            aria-label="FNE, retourner à l’accueil"
          >
            <span className="grid size-11 place-items-center rounded-lg bg-[#087a49] text-sm font-bold tracking-wide text-white">
              FNE
            </span>
            <span className="hidden text-sm font-medium text-[#36443b] sm:inline">
              Mon espace d’accompagnement
            </span>
          </Link>
          <Link
            href="/onboarding?mode=edit"
            className="text-sm font-medium text-[#087a49] underline-offset-4 hover:underline"
          >
            Modifier mon profil
          </Link>
        </div>
      </header>

      <section className="fne-texture-background text-white">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-sm font-semibold tracking-[0.14em] text-[#a6f2c5] uppercase">
            Mon parcours FNE · Étape 1 sur 5
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl leading-tight font-normal tracking-tight sm:text-5xl">
            Bienvenue, {firstName}.
            <span className="mt-2 block text-white/85">
              Découvrons la suite de ton accompagnement.
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Ton profil est enregistré. Voici les démarches qui peuvent t’aider
            à avancer vers ton objectif professionnel, à ton rythme.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            {targetRole && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm">
                <BriefcaseBusiness size={15} aria-hidden="true" />
                {targetRole}
              </span>
            )}
            {draft.city && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm">
                <MapPin size={15} aria-hidden="true" />
                {draft.city}
                {draft.region ? ` · ${draft.region}` : ""}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)]">
        <section aria-labelledby="journey-title">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#dff4e7] text-[#087a49]">
              <Check size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-[#087a49] uppercase">
                Étape 1 · Maintenant
              </p>
              <h2
                id="journey-title"
                className="mt-1 text-2xl font-medium tracking-tight sm:text-3xl"
              >
                Comprendre les prochaines démarches
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5b625e] sm:text-base">
                Chaque étape peut être adaptée à ta situation. Un conseiller
                FNE reste responsable des décisions liées à ton dossier.
              </p>
            </div>
          </div>

          <ol className="space-y-3">
            {journeySteps.map(({ title, description, Icon }, index) => (
              <li key={title}>
                <Card className="border border-[#dce9df] bg-white shadow-sm ring-0">
                  <CardContent className="flex gap-4 p-4 sm:p-5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#edf7f0] text-[#087a49]">
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wide text-[#748078] uppercase">
                        Étape {index + 2} · À venir
                      </p>
                      <h3 className="mt-1 font-semibold text-[#1d3024]">
                        {title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-[#5b625e]">
                        {description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-4">
          <Card className="border border-[#dce9df] bg-white shadow-sm ring-0">
            <CardHeader>
              <CardTitle className="text-lg text-[#1d3024]">
                Ton point de départ
              </CardTitle>
              <CardDescription>
                Les informations que tu as partagées à l’inscription.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pb-5">
              <ProfileDetail label="Ta situation">
                {draft.situation
                  ? situationLabels[draft.situation]
                  : "À préciser"}
              </ProfileDetail>
              <ProfileDetail label="Ton objectif">
                {goal || "À préciser"}
              </ProfileDetail>
              <ProfileDetail label="Langue d’accompagnement">
                {languageLabel}
              </ProfileDetail>
              {draft.skills && draft.skills.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-medium text-[#748078]">
                    Compétences à valoriser
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {draft.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-[#e7f6ec] px-2.5 py-1 text-xs font-medium text-[#087a49]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <Button
                render={<Link href="/onboarding?mode=edit" />}
                nativeButton={false}
                variant="outline"
                className="h-10 w-full border-[#cfe0d3] bg-white text-[#087a49] hover:bg-[#f1f8f3]"
              >
                Mettre à jour mon profil
                <ArrowRight aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>

          <Card className="border border-[#dce9df] bg-[#edf7f0] shadow-none ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-[#1d3024]">
                <ClipboardList
                  size={18}
                  className="text-[#087a49]"
                  aria-hidden="true"
                />
                Une orientation adaptée à ta situation
              </CardTitle>
              <CardDescription className="leading-6 text-[#4c5d52]">
                {draft.situation === "rural_job_seeker"
                  ? "Ton projet en milieu rural pourra être pris en compte dans la recherche de pistes d’emploi, de formation ou d’accompagnement."
                  : draft.situation === "career_change"
                    ? "Ton objectif de reconversion pourra guider l’exploration de métiers et de formations adaptés."
                    : "Ton parcours, tes compétences et tes objectifs aideront à explorer des pistes d’emploi ou de formation."}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs leading-5 text-[#526258]">
                Les pistes proposées ne confirment pas l’éligibilité à un
                programme. Les décisions administratives restent du ressort
                des personnes habilitées à la FNE.
              </p>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Button
              render={<Link href="/offres" />}
              nativeButton={false}
              className="h-11 flex-1 bg-[#087a49] text-white hover:bg-[#06663d]"
            >
              Explorer les opportunités
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button
              render={<Link href="/formation" />}
              nativeButton={false}
              variant="outline"
              className="h-11 flex-1 border-[#cfe0d3] bg-white text-[#087a49] hover:bg-[#f1f8f3]"
            >
              Découvrir la formation
              <GraduationCap aria-hidden="true" />
            </Button>
          </div>
        </aside>
      </div>

      <footer className="border-t border-[#e2e8e3] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs leading-5 text-[#68726b] sm:px-8">
          <p>
            L’accompagnement complète les dispositifs de la FNE. Une
            recommandation automatisée n’est ni une décision d’éligibilité ni
            une décision de rejet.
          </p>
          <Link
            href="/"
            className="w-fit font-medium text-[#087a49] underline-offset-4 hover:underline"
          >
            Retour à l’accueil FNE
          </Link>
        </div>
      </footer>
    </main>
  );
}

function ProfileDetail({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-[#748078]">{label}</p>
      <p className="mt-1 text-sm font-medium text-[#26392d]">{children}</p>
    </div>
  );
}
