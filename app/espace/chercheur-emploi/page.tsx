import { eq } from "drizzle-orm";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { CvUploader } from "@/components/espace/cv-uploader";
import { DiagnosticTransitionLink } from "@/components/espace/diagnostic-transition-link";
import { IdentityDocumentSection } from "@/components/espace/identity-document-section";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  getLocalBiometricStatus,
  IdentifySyncError,
  type LocalBiometricStatus,
} from "@/lib/skillwokz-identify";
import {
  beneficiaryCv,
  beneficiaryIdentityDocument,
  onboardingProfile,
} from "@/lib/db/schema";
import type { BeneficiarySituation } from "@/lib/onboarding";
import { workspacePaths } from "@/lib/routes";

export default async function BeneficiaryDossierPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/connexion");
  }

  const [profile] = await db
    .select({ data: onboardingProfile.data })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (!profile || profile.data.profileType !== "beneficiary") {
    redirect("/onboarding");
  }

  const [cv] = await db
    .select({
      fileName: beneficiaryCv.fileName,
      fileSize: beneficiaryCv.fileSize,
      uploadedAt: beneficiaryCv.uploadedAt,
      extractionStatus: beneficiaryCv.extractionStatus,
      ragIndexStatus: beneficiaryCv.ragIndexStatus,
    })
    .from(beneficiaryCv)
    .where(eq(beneficiaryCv.userId, session.user.id))
    .limit(1);

  const [identityDocument] = await db
    .select({
      fileName: beneficiaryIdentityDocument.fileName,
      fileSize: beneficiaryIdentityDocument.fileSize,
      uploadedAt: beneficiaryIdentityDocument.uploadedAt,
    })
    .from(beneficiaryIdentityDocument)
    .where(eq(beneficiaryIdentityDocument.userId, session.user.id))
    .limit(1);

  let localBiometricStatus: LocalBiometricStatus | null = null;
  let localBiometricConfigurationUnavailable = false;
  if (
    process.env.NODE_ENV === "development" &&
    process.env.OPEN_SOURCE_BIOMETRIC_PILOT === "true"
  ) {
    try {
      localBiometricStatus = await getLocalBiometricStatus();
    } catch (error) {
      if (!(error instanceof IdentifySyncError)) {
        throw error;
      }
      localBiometricConfigurationUnavailable = true;
      console.error("Could not load local biometric pilot status.", {
        reason: error.reason,
        statusCode: error.statusCode,
      });
    }
  }

  const targetRole =
    profile.data.targetRole === "Autre"
      ? profile.data.customTargetRole
      : profile.data.targetRole;
  const objective =
    profile.data.goal === "Autre" ? profile.data.customGoal : profile.data.goal;
  const hasIdentity = Boolean(
    profile.data.firstName &&
    profile.data.lastName &&
    profile.data.city &&
    session.user.email,
  );
  const hasDiploma = Boolean(profile.data.diploma);
  const hasCv = Boolean(cv);
  const hasObjective = Boolean(
    profile.data.situation && profile.data.goal && targetRole,
  );
  const hasIdentityDocument = Boolean(identityDocument);
  const dossierSections = [
    { title: "Identité et contact", complete: hasIdentity },
    { title: "Diplôme et parcours", complete: hasDiploma },
    { title: "CV", complete: hasCv },
    { title: "Objectif et situation", complete: hasObjective },
    { title: "Pièce d’identité déposée", complete: hasIdentityDocument },
  ];
  const completedCount = dossierSections.filter(
    (section) => section.complete,
  ).length;
  const completionPercent = Math.round(
    (completedCount / dossierSections.length) * 100,
  );

  return (
    <main className="space-y-5 pb-2 sm:space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-[#087a49]">
          ÉTAPE 1 SUR 5 · PROGRAMME D’INSERTION
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#17231b] sm:text-3xl">
          Mon dossier FNE
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[#5b665e] sm:text-base">
          Ton profil a prérempli plusieurs éléments. Ouvre chaque rubrique pour
          les vérifier, compléter ton parcours et ajouter une pièce si elle est
          demandée.
        </p>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.8fr)]">
        <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
          <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6 sm:py-5">
            <CardTitle className="text-lg font-semibold text-[#22372a]">
              Contenu du dossier
            </CardTitle>
            <CardDescription className="leading-5 text-[#657168]">
              Sélectionne une rubrique pour afficher son contenu.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 py-0 sm:px-6">
            <DossierSection
              title="Identité et contact"
              summary="Repris de ton profil"
              complete={hasIdentity}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <InfoItem label="Nom complet">
                  {profile.data.firstName} {profile.data.lastName}
                </InfoItem>
                <InfoItem label="Adresse e-mail">{session.user.email}</InfoItem>
                <InfoItem label="Ville">
                  {profile.data.city || "À préciser"}
                </InfoItem>
              </div>
            </DossierSection>

            <DossierSection
              title="Diplôme et parcours"
              summary={profile.data.diploma || "Diplôme à préciser"}
              complete={hasDiploma}
            >
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <InfoItem label="Métier recherché">
                    {targetRole || "À préciser"}
                  </InfoItem>
                  <InfoItem label="Dernier diplôme">
                    {profile.data.diploma || "À préciser"}
                  </InfoItem>
                </div>
                {profile.data.skills && profile.data.skills.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium tracking-wide text-[#6b756e] uppercase">
                      Compétences repérées
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {profile.data.skills.map((skill) => (
                        <li
                          key={skill}
                          className="rounded-full border border-[#b8e4c7] bg-[#edfaf1] px-3 py-1 text-sm font-medium text-[#17643a]"
                        >
                          {skill}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </DossierSection>

            <DossierSection
              title="CV"
              summary={
                cv
                  ? `CV enregistré le ${formatDate(cv.uploadedAt)}`
                  : "À téléverser · PDF de 8 Mo maximum"
              }
              complete={hasCv}
            >
              <CvUploader
                currentDocument={
                  cv
                    ? {
                        ...cv,
                        uploadedAt: cv.uploadedAt.toISOString(),
                      }
                    : null
                }
              />
            </DossierSection>

            <DossierSection
              title="Objectif et situation"
              summary={`${targetRole || "Métier à préciser"} · ${formatSituation(profile.data.situation)}`}
              complete={hasObjective}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <InfoItem label="Objectif professionnel">
                  {objective || "À préciser"}
                </InfoItem>
                <InfoItem label="Situation actuelle">
                  {formatSituation(profile.data.situation)}
                </InfoItem>
              </div>
            </DossierSection>

            <DossierSection
              value="identity-document"
              title="Pièce d’identité déposée"
              summary={
                identityDocument
                  ? `Pièce téléversée le ${formatDate(identityDocument.uploadedAt)} · contrôle technique non décisionnel`
                  : "Pièce à téléverser · contrôle d’identité à effectuer"
              }
              complete={hasIdentityDocument}
            >
              <IdentityDocumentSection
                currentDocument={
                  identityDocument
                    ? {
                        ...identityDocument,
                        uploadedAt: identityDocument.uploadedAt.toISOString(),
                      }
                    : null
                }
                uploadEnabled={process.env.NODE_ENV === "development"}
                verificationEnabled={localBiometricStatus?.enabled ?? false}
                unavailableReason={
                  localBiometricConfigurationUnavailable
                    ? "configuration"
                    : (localBiometricStatus?.reason ?? "disabled")
                }
              />
            </DossierSection>
          </CardContent>
        </Card>

        <aside className="space-y-5">
          <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
            <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 pt-4 sm:px-5">
              <CardTitle className="text-base font-semibold text-[#26392d]">
                Dossier complété
              </CardTitle>
              <span className="text-sm font-semibold text-[#087a49]">
                {completionPercent} %
              </span>
            </CardHeader>
            <CardContent className="space-y-4 p-4 pt-3 sm:p-5 sm:pt-3">
              <div
                role="progressbar"
                aria-label="Complétude indicative du dossier"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={completionPercent}
                className="h-2 overflow-hidden rounded-full bg-[#e5e8e4]"
              >
                <div
                  className="h-full rounded-full bg-[#20bb61] transition-[width]"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <ul className="space-y-3">
                {dossierSections.map((section) => (
                  <li
                    key={section.title}
                    className="flex items-start gap-2 text-sm leading-5"
                  >
                    {section.complete ? (
                      <CheckCircle2
                        size={17}
                        className="mt-0.5 shrink-0 text-[#159447]"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        size={17}
                        className="mt-0.5 shrink-0 text-[#d45f16]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={
                        section.complete ? "text-[#45554a]" : "text-[#83502d]"
                      }
                    >
                      {section.title}
                    </span>
                  </li>
                ))}
              </ul>
              <div
                role="status"
                className="flex items-start gap-2 rounded-md border border-[#f1d49e] bg-[#fff9ed] p-3 text-xs leading-5 text-[#77400f]"
              >
                <ShieldCheck
                  size={17}
                  className="mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-semibold">
                    Validation d’identité par un agent FNE : en attente.
                  </strong>{" "}
                  {identityDocument
                    ? "La pièce est déposée, mais le contrôle technique ne vaut pas une validation. La revue humaine n’est pas encore connectée."
                    : "Elle pourra être demandée après le dépôt de la pièce. Aucun agent n’a encore validé cette étape."}
                </span>
              </div>
              <p className="text-xs leading-5 text-[#68736b]">
                Cet indicateur aide à préparer ton dossier. Il ne confirme ni
                l’identité ni l’éligibilité à un dispositif FNE.
              </p>
              <DiagnosticTransitionLink
                href={workspacePaths.beneficiaryDiagnostic}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#111111] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#292929] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
              >
                Continuer vers le diagnostic
                <ArrowRight size={17} aria-hidden="true" />
              </DiagnosticTransitionLink>
            </CardContent>
          </Card>

          <div className="space-y-2 px-1 text-xs leading-5 text-[#68736b]">
            <p>
              Ton CV est accessible publiquement à toute personne qui possède
              son lien.
            </p>
            {identityDocument ? (
              <p>
                Un ancien document d’identité est associé à ce dossier. Son
                stockage peut être public en développement; n’utilise que des
                données fictives.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </main>
  );
}

function DossierSection({
  value,
  title,
  summary,
  complete,
  children,
}: {
  value?: string;
  title: string;
  summary: string;
  complete: boolean;
  children: ReactNode;
}) {
  return (
    <details
      id={value}
      className="group border-b border-[#e8ece8] last:border-b-0"
    >
      <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center gap-3 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] [&::-webkit-details-marker]:hidden">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full ${
            complete ? "text-[#159447]" : "text-[#d45f16]"
          }`}
        >
          {complete ? (
            <CheckCircle2 size={19} aria-hidden="true" />
          ) : (
            <AlertCircle size={19} aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-sm font-semibold text-[#27372d]">
            {title}
          </span>
          <span className="mt-0.5 block truncate text-xs leading-4 text-[#69746c]">
            {summary}
          </span>
        </span>
        <span className="hidden shrink-0 text-xs font-medium text-[#68736b] sm:inline">
          {complete ? "Complété" : "À compléter"}
        </span>
        <ChevronDown
          size={18}
          className="shrink-0 text-[#67736a] transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-4 pb-5 pl-11 pr-1 sm:pl-11">{children}</div>
    </details>
  );
}

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-medium tracking-wide text-[#6b756e] uppercase">
        {label}
      </p>
      <div className="break-words text-sm font-medium leading-5 text-[#26392d]">
        {children}
      </div>
    </div>
  );
}

function formatSituation(situation: BeneficiarySituation | undefined) {
  const labels: Record<BeneficiarySituation, string> = {
    young_graduate: "Jeune diplômé·e",
    first_job: "Premier emploi",
    job_seeker: "En recherche d’emploi",
    career_change: "En reconversion",
    experienced_professional: "Professionnel·le expérimenté·e",
    returning_diaspora: "De retour de l’étranger",
    rural_job_seeker: "Projet professionnel en zone rurale",
    adapted_support: "Parcours d’insertion adapté",
  };

  return situation ? labels[situation] : "À préciser";
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}
