"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Check, Menu, Mic, MicOff, X } from "lucide-react";

import { BeneficiaryAssignmentStatusLive } from "@/components/espace/beneficiary-assignment-status-live";
import { AccountAvatarMenu } from "@/components/espace/account-avatar-menu";
import { DiagnosticTransitionLink } from "@/components/espace/diagnostic-transition-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { fneAgencyDirectory, fneRegions, type OnboardingDraft } from "@/lib/onboarding";
import { workspacePaths } from "@/lib/routes";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

type Section =
  | "dashboard"
  | "diagnostic"
  | "revue"
  | "accompagnement"
  | "suivi"
  | "parametres";

export function EntrepreneurWorkspace({
  section,
  project,
  userName,
  email,
  settingsContent,
  identityContent,
  diagnosticContent,
}: {
  section: Section;
  project: OnboardingDraft;
  userName: string;
  email: string;
  settingsContent?: ReactNode;
  identityContent?: ReactNode;
  diagnosticContent?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [draft, setDraft] = useState(project);
  const [isSaving, setIsSaving] = useState(false);
  const [shareConsent, setShareConsent] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activityStatus, setActivityStatus] = useState<
    "not_started" | "active" | "growing" | "paused"
  >(draft.entrepreneurActivityStatus ?? "not_started");
  const [followUpNotes, setFollowUpNotes] = useState(
    draft.entrepreneurFollowUpNotes ?? "",
  );
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");

  async function save(update: Partial<OnboardingDraft>, text: string) {
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/entrepreneur/project", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        project?: OnboardingDraft;
        error?: string;
      };
      if (!response.ok || !payload.project) {
        throw new Error(payload.error ?? "Le projet n’a pas pu être enregistré.");
      }
      setDraft(payload.project);
      setNotice(text);
      return true;
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Le projet n’a pas pu être enregistré.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  const currentStep =
    section === "dashboard" ? 1 :
    section === "diagnostic" ? 2 :
    section === "revue" ? 3 :
    section === "suivi" ? 4 : 0;

  const headerLinks = [
    { label: "Mon projet", href: workspacePaths.entrepreneur },
    { label: "Accompagnement", href: workspacePaths.entrepreneurPlan },
    { label: "Suivi", href: workspacePaths.entrepreneurFollowUp },
  ];
  const stepLinks = [
    { id: 1, label: "Mon projet", href: workspacePaths.entrepreneur },
    { id: 2, label: "Entretien avec Suzanne", href: workspacePaths.entrepreneurDiagnostic },
    { id: 3, label: "Revue FNE", href: workspacePaths.entrepreneurReview },
    { id: 4, label: "Suivi", href: workspacePaths.entrepreneurFollowUp },
  ];

  const milestones = draft.entrepreneurPlanMilestones ?? [];
  const projectFields = [
    draft.projectName || draft.organizationName,
    draft.projectProblem,
    draft.projectCustomers,
    draft.projectDescription,
    draft.sector,
  ];
  const projectPercent = Math.round(
    (projectFields.filter((value) => typeof value === "string" && value.trim()).length / 5) * 100,
  );
  const reviewSector = draft.sector?.toLocaleLowerCase("fr") ?? "";
  const reviewOrientations: Array<"CIIEJ" | "MICROPAR" | "PADER"> =
    draft.entrepreneurStage === "idea" ||
    reviewSector.includes("service") ||
    reviewSector.includes("commerce")
      ? ["CIIEJ", "MICROPAR"]
      : reviewSector.includes("agric") ||
          reviewSector.includes("élev") ||
          reviewSector.includes("rural")
        ? ["PADER", "MICROPAR"]
        : ["MICROPAR", "CIIEJ"];

  async function saveDashboard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.region && !fneAgencyDirectory.some((agency) => agency.region === draft.region && agency.city === draft.city)) {
      setError("Choisis une ville de rattachement FNE dans la région sélectionnée.");
      return;
    }
    const goToDiagnostic = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("name") === "continue";
    const saved = await save(
      {
        ...(draft.region && draft.city ? { region: draft.region, city: draft.city } : {}),
        projectName: draft.projectName ?? draft.organizationName ?? "",
        projectProblem: draft.projectProblem,
        projectCustomers: draft.projectCustomers,
        projectDescription: draft.projectDescription,
        entrepreneurCurrentStep: 2,
      },
      "Les informations du projet ont été enregistrées.",
    );
    if (saved && goToDiagnostic) router.push(workspacePaths.entrepreneurDiagnostic);
  }

  async function requestReview() {
    if (!shareConsent) {
      setError("Confirme le partage de la synthèse avant la transmission.");
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      const response = await fetch("/api/diagnostic/share-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareSummary: true }),
      });
      const result = await response.json() as { error?: string; status?: string };
      if (!response.ok) throw new Error(result.error ?? "La transmission a échoué.");
      await save(
      {
        entrepreneurReviewStatus: "requested",
        entrepreneurOrientation: reviewOrientations,
        entrepreneurCurrentStep: 3,
      },
      result.status === "queued" ? "Dossier placé en attente d’un conseiller." : "Dossier attribué à un conseiller.",
      );
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "La transmission a échoué.");
    } finally {
      setIsSaving(false);
    }
  }

  function addMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!milestoneTitle.trim()) return;
    void save(
      {
        entrepreneurPlanMilestones: [
          ...milestones,
          {
            id: crypto.randomUUID(),
            title: milestoneTitle.trim(),
            dueDate: milestoneDate || undefined,
            status: "pending",
          },
        ],
        entrepreneurCurrentStep: 4,
      },
      "Le jalon a été ajouté.",
    );
    setMilestoneTitle("");
  }

  function updateMilestone(id: string, status: "pending" | "in_progress" | "done") {
    void save(
      {
        entrepreneurPlanMilestones: milestones.map((milestone) =>
          milestone.id === id ? { ...milestone, status } : milestone,
        ),
        entrepreneurCurrentStep: 4,
      },
      "L’état du jalon a été mis à jour.",
    );
  }

  function saveFollowUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(
      {
        entrepreneurActivityStatus: activityStatus,
        entrepreneurFollowUpNotes: followUpNotes,
        entrepreneurCurrentStep: 5,
      },
      "Le suivi de ton activité a été enregistré.",
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f4f1] text-[#17231b]">
      <header className="sticky top-0 z-30 border-b border-[#e2e8e3] bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href={workspacePaths.entrepreneur} aria-label="FNE, mon projet" className="shrink-0">
            <Image src="/logo.png" alt="FNE" width={203} height={250} priority className="h-10 w-auto object-contain sm:h-12" />
          </Link>
          <nav aria-label="Navigation de l’espace entrepreneur" className="hidden min-w-0 flex-1 justify-center gap-2 md:flex">
            {headerLinks.map((item) => (
              <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={`rounded-md px-3 py-2 text-sm font-medium ${pathname === item.href ? "bg-[#42dc82] text-[#082c19]" : "text-[#36443b] hover:bg-[#f1f8f3] hover:text-[#087a49]"}`}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <AccountAvatarMenu userName={userName} email={email} role="entrepreneur" showName />
            <button type="button" aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen((open) => !open)} className="inline-flex size-10 items-center justify-center rounded-md border border-[#d8e2da] md:hidden">
              {isMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
        {isMenuOpen ? (
          <nav aria-label="Navigation mobile de l’espace entrepreneur" className="border-t border-[#e2e8e3] bg-white p-3 md:hidden">
            {headerLinks.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setIsMenuOpen(false)} className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-[#36443b]">
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:px-8">
        <aside className="min-w-0">
          <nav aria-label="Étapes de mon projet entrepreneurial">
            <ol className="flex gap-2 overflow-x-auto p-3 lg:flex-col lg:overflow-visible lg:p-0">
              {stepLinks.map((step) => {
                const isCurrent = step.id === currentStep;
                const isComplete = step.id < currentStep;
                const linkClassName = `flex min-h-12 min-w-44 items-center gap-3 rounded-md px-3 py-3 lg:min-w-0 ${isCurrent ? "bg-[#42dc82] text-[#082c19]" : "text-[#455149] hover:bg-[#f1f8f3]"}`;
                const linkContent = (
                  <>
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ${isCurrent ? "border-[#082c19] bg-[#082c19] text-white" : isComplete ? "border-[#16854d] bg-[#edfaf1] text-[#087a49]" : "border-[#cfd8d0] bg-white"}`}>
                      {isComplete ? <Check size={15} /> : step.id}
                    </span>
                    <span className="text-sm font-medium">{step.label}</span>
                  </>
                );
                return (
                  <li key={step.id} className="shrink-0 lg:shrink">
                    {step.id === 2 ? (
                      <DiagnosticTransitionLink
                        href={step.href}
                        aria-current={isCurrent ? "step" : undefined}
                        className={linkClassName}
                      >
                        {linkContent}
                      </DiagnosticTransitionLink>
                    ) : (
                      <Link
                        href={step.href}
                        aria-current={isCurrent ? "step" : undefined}
                        className={linkClassName}
                      >
                        {linkContent}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>
        <main className="min-w-0 space-y-5">
          {error ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}
          {notice ? <p role="status" className="rounded-md border border-[#b8d7c1] bg-[#eff8f1] p-3 text-sm text-[#17643a]">{notice}</p> : null}

          {section === "parametres" ? settingsContent : section === "dashboard" ? (
            <>
              <PageHeader step="ÉTAPE 1 SUR 4 · MON PROJET" title="Tableau de bord du projet" description="Reprends les informations de ton onboarding et précise les éléments utiles à ton accompagnement." />
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle className="text-lg">Avancement du dossier projet</CardTitle>
                    <Badge className="border-0 bg-[#eaf9ef] text-[#17643a]">{projectPercent} % renseigné</Badge>
                  </div>
                  <Progress value={projectPercent} className="mt-3" />
                </CardHeader>
                <CardContent className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
                  <Info label="Nom du projet">{draft.projectName || draft.organizationName || "À préciser"}</Info>
                  <Info label="Avancement">{draft.entrepreneurStage === "idea" ? "J’ai une idée" : draft.entrepreneurStage === "preparing" ? "Je prépare mon activité" : draft.entrepreneurStage === "operating" ? "Mon activité existe" : "À préciser"}</Info>
                  <Info label="Secteur">{draft.sector || "À préciser"}</Info>
                  <Info label="Localisation">{[draft.city, draft.region].filter(Boolean).join(" · ") || "À préciser"}</Info>
                  <Link href="/onboarding?mode=edit" className="text-sm font-medium text-[#087a49] underline">Modifier mon profil et mes préférences</Link>
                </CardContent>
              </Card>
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6">
                  <CardTitle className="text-lg">Vérifier mon identité</CardTitle>
                  <CardDescription className="leading-5 text-[#657168]">
                    Prépare ta pièce et, si le prototype est disponible,
                    effectue le contrôle technique non décisionnel.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-6">{identityContent}</CardContent>
              </Card>
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6"><CardTitle className="text-lg">Décrire mon projet</CardTitle></CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <form onSubmit={saveDashboard} className="space-y-4">
                    <Field label="Région pour le suivi FNE">
                      <select value={draft.region ?? ""} onChange={(event) => setDraft((current) => ({ ...current, region: event.target.value, city: "" }))} className="min-h-11 w-full rounded-md border border-[#dce2dc] bg-white px-3">
                        <option value="">Choisir une région</option>
                        {fneRegions.map((region) => <option key={region} value={region}>{region}</option>)}
                      </select>
                    </Field>
                    <Field label="Ville de rattachement FNE">
                      <select value={draft.city ?? ""} onChange={(event) => setDraft((current) => ({ ...current, city: event.target.value }))} className="min-h-11 w-full rounded-md border border-[#dce2dc] bg-white px-3">
                        <option value="">Choisir une ville</option>
                        {[...new Set(fneAgencyDirectory.filter((agency) => agency.region === draft.region).map((agency) => agency.city))].map((city) => <option key={city} value={city}>{city}</option>)}
                      </select>
                    </Field>
                    <Field label="Nom du projet"><Input maxLength={160} value={draft.projectName ?? draft.organizationName ?? ""} onChange={(event) => { const value = event.currentTarget.value; setDraft((current) => ({ ...current, projectName: value })); }} /></Field>
                    <VoiceField id="project-problem" label="Problème ou besoin traité" rows={4} maxLength={1000} value={draft.projectProblem ?? ""} onChange={(value) => setDraft((current) => ({ ...current, projectProblem: value }))} />
                    <VoiceField id="project-customers" label="Clients ou bénéficiaires visés" rows={3} maxLength={1000} value={draft.projectCustomers ?? ""} onChange={(value) => setDraft((current) => ({ ...current, projectCustomers: value }))} />
                    <VoiceField id="project-description" label="Description de l’activité" rows={5} maxLength={2000} value={draft.projectDescription ?? ""} onChange={(value) => setDraft((current) => ({ ...current, projectDescription: value }))} />
                    <p className="text-xs leading-5 text-[#657168]">La dictée nécessite l’accès au microphone. Le navigateur peut transmettre l’audio à son service vocal; l’application enregistre le texte reconnu lorsque tu sauvegardes.</p>
                    <div className="flex flex-wrap gap-3">
                      <Button type="submit" disabled={isSaving} variant="outline" className="min-h-11">{isSaving ? "Enregistrement…" : "Enregistrer mon projet"}</Button>
                      <Button type="submit" name="continue" disabled={isSaving} className="min-h-11 bg-[#087a49] text-white hover:bg-[#06663d]">Enregistrer et passer à Suzanne</Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </>
          ) : section === "diagnostic" ? (
            <>
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="px-4 py-4 sm:px-6">
                  <CardTitle className="text-lg">Mon projet pour l’entretien</CardTitle>
                  <CardDescription>Les informations enregistrées sont transmises à Suzanne au démarrage d’un entretien.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 px-4 pb-5 sm:grid-cols-2 sm:px-6">
                  <Info label="Projet">{project.projectName ?? project.organizationName ?? "À préciser"}</Info>
                  <Info label="Secteur">{project.sector || "À préciser"}</Info>
                  <Info label="Localisation">{[project.city, project.region].filter(Boolean).join(" · ") || "À préciser"}</Info>
                  <Info label="Avancement">{project.entrepreneurStage === "idea" ? "J’ai une idée" : project.entrepreneurStage === "preparing" ? "Je prépare mon activité" : project.entrepreneurStage === "operating" ? "Mon activité existe" : "À préciser"}</Info>
                  <Info label="Besoin traité">{project.projectProblem || "À préciser"}</Info>
                  <Info label="Clients visés">{project.projectCustomers || "À préciser"}</Info>
                  <Info label="Description">{project.projectDescription || "À préciser"}</Info>
                  <Link href={workspacePaths.entrepreneur} className="text-sm font-medium text-[#087a49] underline">Modifier les informations du projet</Link>
                </CardContent>
              </Card>
              {diagnosticContent}
            </>
          ) : section === "revue" ? (
            <>
              <PageHeader step="ÉTAPE 3 SUR 4 · REVUE FNE" title="Revue et orientation" description="Prépare ton dossier pour une revue humaine. Les pistes ci-dessous sont des suggestions à confirmer par le FNE." />
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="px-4 py-4 sm:px-6"><CardTitle className="text-lg">Dispositifs à examiner</CardTitle></CardHeader>
                <CardContent className="space-y-4 px-4 pb-5 sm:px-6">
                  {reviewOrientations.map((item) => (
                    <div key={item} className="rounded-md border border-[#dce2dc] p-4">
                      <p className="font-semibold text-[#26392d]">{item}</p>
                      <p className="mt-1 text-sm leading-6 text-[#657168]">{item === "CIIEJ" ? "À examiner pour structurer une idée." : item === "MICROPAR" ? "À examiner pour créer ou développer une micro-entreprise." : "À examiner pour certains projets ruraux."}</p>
                    </div>
                  ))}
                  <p className="rounded-md border border-[#efd38e] bg-[#fff9ed] p-3 text-sm leading-6 text-[#77400f]">Suzanne aide à préparer le dossier. Elle ne confirme ni l’éligibilité ni l’octroi d’un appui.</p>
                  <label className="flex items-start gap-3 text-sm text-[#36443b]">
                    <input type="checkbox" checked={shareConsent} onChange={(event) => setShareConsent(event.target.checked)} />
                    J’autorise la transmission de la synthèse de Suzanne à un conseiller FNE de ma zone.
                  </label>
                  <p className="text-sm text-[#657168]">La transmission nécessite une synthèse terminée et une ville de rattachement FNE enregistrée dans Mon projet.</p>
                  <Button type="button" onClick={() => void requestReview()} disabled={isSaving} className="min-h-11 bg-[#087a49] text-white hover:bg-[#06663d]">{isSaving ? "Enregistrement…" : draft.entrepreneurReviewStatus === "requested" ? "Demande déjà enregistrée" : "Demander une revue FNE"}</Button>
                </CardContent>
              </Card>
            </>
          ) : section === "accompagnement" ? (
            <>
              <PageHeader step="ACCOMPAGNEMENT" title="Plan d’accompagnement" description="Découpe les prochaines démarches en jalons concrets à suivre avec ton conseiller." />
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6"><CardTitle className="text-lg">Ajouter un jalon</CardTitle></CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <form onSubmit={addMilestone} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end">
                    <VoiceField id="entrepreneur-milestone" label="Action" control="input" value={milestoneTitle} onChange={setMilestoneTitle} maxLength={160} placeholder="Ex. Réaliser une étude de marché" />
                    <Field label="Échéance"><Input type="date" value={milestoneDate} onChange={(event) => setMilestoneDate(event.currentTarget.value)} /></Field>
                    <Button type="submit" disabled={isSaving || !milestoneTitle.trim()} className="min-h-11 bg-[#087a49] text-white hover:bg-[#06663d]">Ajouter</Button>
                  </form>
                  <p className="mt-3 text-xs leading-5 text-[#657168]">La dictée nécessite l’accès au microphone. Le navigateur peut transmettre l’audio à son service vocal; l’application enregistre le texte reconnu lorsque tu sauvegardes.</p>
                </CardContent>
              </Card>
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6"><CardTitle className="text-lg">Mes jalons</CardTitle></CardHeader>
                <CardContent className="divide-y divide-[#e8ece8] px-4 sm:px-6">
                  {milestones.length ? milestones.map((milestone) => (
                    <div key={milestone.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div><p className="font-medium text-[#26392d]">{milestone.title}</p>{milestone.dueDate ? <p className="mt-1 text-xs text-[#657168]">Échéance : {milestone.dueDate}</p> : null}</div>
                      <div className="flex flex-wrap gap-2">
                        {(["pending", "in_progress", "done"] as const).map((status) => (
                          <Button key={status} type="button" size="sm" variant={milestone.status === status ? "default" : "outline"} disabled={isSaving} onClick={() => updateMilestone(milestone.id, status)}>
                            {status === "pending" ? "À faire" : status === "in_progress" ? "En cours" : "Terminé"}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )) : <p className="py-5 text-sm leading-6 text-[#657168]">Aucun jalon n’est encore planifié.</p>}
                </CardContent>
              </Card>
            </>
          ) : (
            <>
              <PageHeader step="ÉTAPE 4 SUR 4 · SUIVI" title="Suivi de l’activité" description="Consulte les demandes de pièces et les messages du conseiller FNE, puis actualise ton activité." />
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="px-4 py-4 sm:px-6"><CardTitle className="text-lg">Messages et signalements FNE</CardTitle></CardHeader>
                <CardContent className="px-4 pb-5 sm:px-6">
                  <BeneficiaryAssignmentStatusLive initialEnabled={true} initialAssignment={null} initialQueuePosition={null} initialReviewHistory={[]} />
                </CardContent>
              </Card>
              <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
                <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6"><CardTitle className="text-lg">Mon suivi</CardTitle></CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <form onSubmit={saveFollowUp} className="space-y-4">
                    <Field label="État actuel de l’activité">
                      <select value={activityStatus} onChange={(event) => setActivityStatus(event.currentTarget.value as "not_started" | "active" | "growing" | "paused")} className="min-h-11 w-full rounded-md border border-[#dce2dc] bg-white px-3 text-sm">
                        <option value="not_started">Pas encore démarrée</option>
                        <option value="active">Activité démarrée</option>
                        <option value="growing">Activité en développement</option>
                        <option value="paused">Activité en pause</option>
                      </select>
                    </Field>
                    <VoiceField id="entrepreneur-follow-up" label="Avancement, difficultés et besoins" rows={6} maxLength={5000} value={followUpNotes} onChange={setFollowUpNotes} />
                    <p className="text-xs leading-5 text-[#657168]">La dictée nécessite l’accès au microphone. Le navigateur peut transmettre l’audio à son service vocal; l’application enregistre le texte reconnu lorsque tu sauvegardes.</p>
                    <Button type="submit" disabled={isSaving} className="min-h-11 bg-[#087a49] text-white hover:bg-[#06663d]">{isSaving ? "Enregistrement…" : "Enregistrer mon suivi"}</Button>
                  </form>
                </CardContent>
              </Card>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function PageHeader({ step, title, description }: { step: string; title: string; description: string }) {
  return (
    <header>
      <p className="text-sm font-semibold tracking-wide text-[#087a49]">{step}</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5b665e]">{description}</p>
    </header>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5 text-sm font-medium text-[#414a44]">{label}{children}</label>;
}

function VoiceField({
  id,
  label,
  value,
  onChange,
  control = "textarea",
  rows = 4,
  maxLength,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  control?: "input" | "textarea";
  rows?: number;
  maxLength: number;
  placeholder?: string;
}) {
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const currentValueRef = useRef(value);

  useEffect(() => {
    currentValueRef.current = value;
  }, [value]);
  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.stop();
    },
    [],
  );

  function toggleDictation() {
    const activeRecognition = recognitionRef.current;
    if (activeRecognition) {
      activeRecognition.stop();
      return;
    }

    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage(
        "La dictée vocale n’est pas disponible dans ce navigateur. Tu peux saisir le texte au clavier.",
      );
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "fr-FR";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result?.isFinal) transcript += result[0].transcript;
      }
      if (!transcript.trim()) return;

      const currentValue = currentValueRef.current;
      const separator = currentValue && !/\s$/.test(currentValue) ? " " : "";
      const nextValue = `${currentValue}${separator}${transcript.trim()}`;
      if (nextValue.length > maxLength) {
        setVoiceMessage(
          `La limite de ${maxLength} caractères est atteinte. La suite de la dictée n’a pas été ajoutée.`,
        );
        recognition.stop();
        return;
      }
      currentValueRef.current = nextValue;
      onChange(nextValue);
    };
    recognition.onerror = (event) => {
      setVoiceMessage(
        event.error === "not-allowed"
          ? "L’accès au microphone a été refusé. Autorise-le dans ton navigateur pour utiliser la dictée."
          : "La dictée s’est interrompue. Tu peux réessayer ou saisir le texte au clavier.",
      );
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    setVoiceMessage("");
    setIsListening(true);
    try {
      recognition.start();
    } catch (startError) {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceMessage(
        startError instanceof Error
          ? "Impossible de démarrer la dictée. Vérifie l’autorisation du microphone et réessaie."
          : "Impossible de démarrer la dictée. Tu peux saisir le texte au clavier.",
      );
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-[#414a44]">
          {label}
        </label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-pressed={isListening}
          onClick={toggleDictation}
          className="min-h-9"
        >
          {isListening ? <MicOff size={15} /> : <Mic size={15} />}
          {isListening ? "Arrêter la dictée" : "Dicter"}
        </Button>
      </div>
      {control === "input" ? (
        <Input
          id={id}
          maxLength={maxLength}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      ) : (
        <Textarea
          id={id}
          rows={rows}
          maxLength={maxLength}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      )}
      {voiceMessage ? (
        <p role="status" className="text-xs leading-5 text-[#657168]">
          {voiceMessage}
        </p>
      ) : null}
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-[#e5e7e5] bg-[#fcfcfa] p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-[#68726b]">{label}</p>
      <p className="mt-1 text-sm font-medium text-[#26392d]">{children}</p>
    </div>
  );
}
