"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ClipboardCheck,
  Languages,
  Plus,
  Sprout,
  UserRound,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  beneficiaryGoals,
  beneficiaryTargetRoles,
  entrepreneurStages,
  fneAdvisorTypes,
  fneAdvisorSpecialties,
  fneOtherFunctions,
  specialtyForAdvisorType,
  fneAgencyDirectory,
  fneRegions,
  focusOptions,
  getOnboardingResumeStep,
  onboardingCompletionSchema,
  onboardingStepOneSchema,
  onboardingStepTwoSchema,
  type BeneficiarySituation,
  type EntrepreneurStage,
  type OnboardingDraft,
  type ProfileType,
} from "@/lib/onboarding";
import { workspacePaths } from "@/lib/routes";

type OnboardingWizardProps = {
  initialData: OnboardingDraft;
  initialCompleted: boolean;
  userName: string;
};

type OnboardingStep = 1 | 2 | 3;

const profileOptions: {
  value: ProfileType;
  agencyRole?: "advisor" | "head";
  label: string;
  description: string;
  Icon: typeof UserRound;
}[] = [
  {
    value: "beneficiary",
    label: "Chercheur ou chercheuse d’emploi",
    description:
      "Jeune diplômé, en recherche d’emploi, en reconversion ou de retour au Cameroun.",
    Icon: UserRound,
  },
  {
    value: "entrepreneur",
    label: "Porteur ou porteuse de projet entrepreneurial",
    description:
      "Lancer une activité, développer une micro-entreprise ou viser l’auto-emploi.",
    Icon: Sprout,
  },
  {
    value: "recruiter",
    label: "Entreprise ou recruteur",
    description: "Présenter mes besoins et suivre les recrutements.",
    Icon: Building2,
  },
  {
    value: "fne_agent",
    agencyRole: "advisor",
    label: "Agent ou conseiller FNE",
    description:
      "Déclarer mon agence, ma fonction et mes domaines d’intervention.",
    Icon: ClipboardCheck,
  },
  {
    value: "fne_agent",
    agencyRole: "head",
    label: "Chef d’agence FNE",
    description: "Suivre les dossiers de mon agence et examiner les demandes de transfert.",
    Icon: Building2,
  },
];

const profileLabels: Record<ProfileType, string> = {
  beneficiary: "Chercheur ou chercheuse d’emploi",
  entrepreneur: "Porteur ou porteuse de projet",
  recruiter: "Entreprise ou recruteur",
  fne_agent: "Agent ou conseiller FNE",
};

const situationOptions: {
  value: BeneficiarySituation;
  label: string;
  description: string;
}[] = [
  {
    value: "young_graduate",
    label: "Étudiant ou jeune diplômé",
    description: "Je cherche un premier emploi ou une première expérience.",
  },
  {
    value: "first_job",
    label: "Primo-demandeur d’emploi",
    description: "Je débute et j’ai peu ou pas d’expérience professionnelle.",
  },
  {
    value: "job_seeker",
    label: "En recherche d’emploi",
    description: "Je cherche un emploi, avec ou sans expérience.",
  },
  {
    value: "career_change",
    label: "En reconversion professionnelle",
    description: "Je souhaite changer de métier ou de secteur.",
  },
  {
    value: "experienced_professional",
    label: "Cadre ou technicien supérieur",
    description: "Je cherche une opportunité correspondant à mon expérience.",
  },
  {
    value: "returning_diaspora",
    label: "De retour de l’étranger",
    description: "Je souhaite valoriser mon expérience ou mes diplômes au Cameroun.",
  },
  {
    value: "rural_job_seeker",
    label: "Projet professionnel en milieu rural",
    description: "Agriculture, élevage, pêche ou sylviculture.",
  },
  {
    value: "adapted_support",
    label: "Je souhaite un accompagnement spécifique",
    description:
      "Un parcours PAIRPPEV peut être envisagé; aucun motif médical n’est demandé ici.",
  },
];

const skillLabels: Record<ProfileType, string> = {
  beneficiary: "Compétences à valoriser",
  entrepreneur: "Compétences ou appuis utiles au projet",
  recruiter: "Compétences recherchées",
  fne_agent: "Domaines d’intervention",
};

const skillSuggestions: Record<ProfileType, string[]> = {
  beneficiary: ["Communication", "Bureautique", "Vente", "Informatique"],
  entrepreneur: ["Gestion", "Comptabilité", "Vente", "Agriculture"],
  recruiter: ["Relation client", "Commerce", "Logistique", "Informatique"],
  fne_agent: ["Orientation", "Emploi", "Formation", "Accompagnement"],
};

const actorJourneys: Record<ProfileType, string[]> = {
  beneficiary: [
    "Compléter mon dossier et préciser mes compétences et mon projet.",
    "Choisir les services d’accompagnement qui correspondent à mes besoins.",
    "Explorer les offres, formations et dispositifs adaptés à ma situation.",
  ],
  entrepreneur: [
    "Préciser l’avancement de mon projet et les appuis dont j’ai besoin.",
    "Être orienté, selon mon projet, vers les dispositifs FNE pertinents.",
    "Préparer la création ou le développement de mon activité avec un suivi.",
  ],
  recruiter: [
    "Décrire les besoins et publier les offres de mon entreprise.",
    "Examiner les profils accessibles selon les permissions.",
    "Suivre les candidatures et renseigner les résultats.",
  ],
  fne_agent: [
    "Préciser mon agence, ma fonction et mes domaines d’intervention.",
    "Découvrir les outils d’accompagnement prévus pour les agents FNE.",
    "Demander aux responsables FNE l’activation séparée des accès internes, si nécessaire.",
  ],
};

const entrepreneurStageLabels: Record<EntrepreneurStage, string> = {
  idea: "J’ai une idée et je souhaite lancer une activité",
  preparing: "Je prépare la création ou le démarrage",
  operating: "Mon activité existe et je souhaite la développer",
};

const emptyDraft: OnboardingDraft = {
  skills: [],
  focusAreas: [],
  consent: false,
};

export function OnboardingWizard({
  initialData,
  initialCompleted,
  userName,
}: OnboardingWizardProps) {
  const router = useRouter();
  const audioRef = useRef<HTMLAudioElement>(null);
  const fallbackName = userName.trim().split(/\s+/);
  const initialDraft: OnboardingDraft = (() => {
    const legacyTargetRole =
      initialData.targetRole &&
      !beneficiaryTargetRoles.some((role) => role === initialData.targetRole)
        ? initialData.targetRole
        : undefined;
    const legacyGoal =
      initialData.goal &&
      !beneficiaryGoals.some((goal) => goal === initialData.goal)
        ? initialData.goal
        : undefined;

    return {
      ...emptyDraft,
      ...initialData,
      firstName: initialData.firstName ?? fallbackName[0] ?? "",
      lastName: initialData.lastName ?? fallbackName.slice(1).join(" "),
      targetRole: legacyTargetRole ? "Autre" : initialData.targetRole,
      customTargetRole: initialData.customTargetRole ?? legacyTargetRole,
      goal: legacyGoal ? "Autre" : initialData.goal,
      customGoal: initialData.customGoal ?? legacyGoal,
    };
  })();
  const [draft, setDraft] = useState<OnboardingDraft>(initialDraft);
  const [step, setStep] = useState<OnboardingStep>(() =>
    getOnboardingResumeStep(initialDraft),
  );
  const [isComplete, setIsComplete] = useState(initialCompleted);
  const [isSaving, setIsSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [soundError, setSoundError] = useState("");
  const profileType = draft.profileType;

  function playClick() {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    void audio.play().then(
      () => setSoundError(""),
      () => setSoundError("Le son du clic n’a pas pu être lu."),
    );
  }

  function handleClickCapture(event: MouseEvent<HTMLElement>) {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('button, [role="button"], [role="checkbox"], a[href]')
    ) {
      playClick();
    }
  }

  function updateDraft<Key extends keyof OnboardingDraft>(
    key: Key,
    value: OnboardingDraft[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setIsComplete(false);
    setSavedNotice("");
    setError("");
  }

  function updateFneRegion(value: string | null) {
    if (value === null) return;
    const region = fneRegions.find((candidate) => candidate === value);
    if (!region) return;

    setDraft((current) => ({
      ...current,
      region,
      city: undefined,
      ...(current.profileType === "fne_agent" ? { organizationName: undefined } : {}),
    }));
    setIsComplete(false);
    setSavedNotice("");
    setError("");
  }

  function updateFneCity(value: string | null) {
    if (value === null) return;
    const city = fneCities.find((candidate) => candidate === value);
    if (!city) return;

    const matchingAgencies = fneAgencyDirectory.filter(
      (agency) => agency.region === draft.region && agency.city === city,
    );
    setDraft((current) => ({
      ...current,
      city,
      ...(current.profileType === "fne_agent" ? { organizationName: matchingAgencies.length === 1 ? matchingAgencies[0].name : undefined } : {}),
    }));
    setIsComplete(false);
    setSavedNotice("");
    setError("");
  }

  function addSkills(rawValue: string) {
    const newSkills = rawValue
      .split(/[,\n]/)
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (!newSkills.length) return;
    if (newSkills.some((skill) => skill.length > 40)) {
      setError("Chaque badge de compétence doit comporter 40 caractères maximum.");
      return;
    }

    const currentSkills = draft.skills ?? [];
    const uniqueSkills = newSkills.filter(
      (skill) =>
        !currentSkills.some(
          (existing) => existing.toLocaleLowerCase() === skill.toLocaleLowerCase(),
        ),
    );

    if (currentSkills.length + uniqueSkills.length > 12) {
      setError("Tu peux ajouter jusqu’à 12 badges.");
      return;
    }

    updateDraft("skills", [...currentSkills, ...uniqueSkills]);
    setTagInput("");
  }

  function toggleFocusArea(area: string) {
    const current = draft.focusAreas ?? [];
    const selected = current.includes(area);
    updateDraft(
      "focusAreas",
      selected ? current.filter((value) => value !== area) : [...current, area],
    );
  }

  async function saveDraft(complete: boolean, resumeStep: OnboardingStep) {
    setIsSaving(true);
    setError("");

    const data = { ...draft, step: resumeStep };

    try {
      const response = await fetch("/api/onboarding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, complete }),
      });
      const result = (await response.json()) as {
        error?: string;
      };

      if (!response.ok) {
        setError(result.error ?? "Impossible d’enregistrer ton profil.");
        return false;
      }

      setDraft(data);
      if (complete) {
        setIsComplete(true);
        setSavedNotice("");
      } else {
        setSavedNotice("Ton brouillon est enregistré. Tu pourras reprendre plus tard.");
      }

      return true;
    } catch {
      setError("Une erreur réseau a empêché l’enregistrement. Réessaie.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function continueToProfile() {
    const validation = onboardingStepOneSchema.safeParse(draft);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Vérifie ton profil.");
      return;
    }

    if (await saveDraft(false, 2)) setStep(2);
  }

  async function continueToJourney() {
    const validation = onboardingStepTwoSchema.safeParse(draft);
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? "Vérifie les champs obligatoires.");
      return;
    }

    if (await saveDraft(false, 3)) setStep(3);
  }

  async function completeOnboarding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = onboardingCompletionSchema.safeParse(draft);
    if (!validation.success) {
      setError(
        validation.error.issues[0]?.message ??
          "Vérifie les informations requises avant de terminer.",
      );
      return;
    }

    if (!(await saveDraft(true, 3))) return;

    if (draft.profileType === "beneficiary") {
      router.replace(workspacePaths.beneficiary);
      return;
    }
    if (draft.profileType === "fne_agent") {
      router.replace(draft.fneAgencyRole === "head" ? "/espace/chef-agence" : workspacePaths.fneAgent);
      return;
    }
    if (draft.profileType === "entrepreneur") {
      router.replace(workspacePaths.entrepreneur);
      return;
    }

    router.refresh();
  }

  function updateProfileType(value: ProfileType) {
    if (profileType === value) return;

    const keepLegacyBeneficiaryData = !profileType && value === "beneficiary";
    setDraft((current) => ({
      ...current,
      profileType: value,
      step: 1,
      situation: keepLegacyBeneficiaryData ? current.situation : undefined,
      entrepreneurStage: undefined,
      goal: keepLegacyBeneficiaryData ? current.goal : undefined,
      customGoal: keepLegacyBeneficiaryData ? current.customGoal : undefined,
      language: keepLegacyBeneficiaryData ? current.language : undefined,
      diploma: keepLegacyBeneficiaryData ? current.diploma : undefined,
      targetRole: keepLegacyBeneficiaryData ? current.targetRole : undefined,
      customTargetRole: keepLegacyBeneficiaryData
        ? current.customTargetRole
        : undefined,
      organizationName: undefined,
      position: undefined,
      fneAdvisorType: undefined,
      fneAgencyRole: "advisor",
      fneAdvisorSpecialties: [],
      fneRequestedSpecialty: undefined,
      sector: undefined,
      region: undefined,
      skills: keepLegacyBeneficiaryData ? current.skills ?? [] : [],
      focusAreas: [],
      consent: false,
    }));
    setStep(1);
    setIsComplete(false);
    setSavedNotice("");
    setError("");
  }

  const selectedGoal = draft.goal === "Autre" ? draft.customGoal : draft.goal;
  const selectedTargetRole =
    draft.targetRole === "Autre"
      ? draft.customTargetRole
      : draft.targetRole;
  const isBeneficiary = profileType === "beneficiary";
  const isAgencyHead = profileType === "fne_agent" && draft.fneAgencyRole === "head";
  const selectedProfileLabel = isAgencyHead
    ? "Chef d’agence FNE"
    : profileType ? profileLabels[profileType] : "";
  const roleJourneys = isAgencyHead
    ? [
        "Consulter les dossiers de ton agence dans l’espace chef d’agence.",
        "Examiner les demandes de transfert et leurs justificatifs.",
        "Valider ou refuser les demandes de transfert.",
      ]
    : profileType ? actorJourneys[profileType] : [];
  const fneCities = draft.region
    ? Array.from(
        new Set(
          fneAgencyDirectory
            .filter((agency) => agency.region === draft.region)
            .map((agency) => agency.city),
        ),
      )
    : [];
  const fneAgencies = fneAgencyDirectory.filter(
    (agency) =>
      agency.region === draft.region && agency.city === draft.city,
  );
  const consentCopy = isBeneficiary
    ? "J’accepte que les informations de mon dossier d’onboarding soient transmises à un conseiller FNE de ma zone pour examen. Le diagnostic avec Suzanne est facultatif; seule son analyse pourra être partagée avec mon accord séparé."
    : profileType === "entrepreneur"
      ? "Je confirme que les informations fournies sur mon projet sont exactes et j’accepte leur utilisation pour me proposer un accompagnement adapté."
      : profileType === "recruiter"
        ? "Je confirme être autorisé(e) à renseigner les informations de cette entreprise et j’accepte leur utilisation pour le suivi des recrutements."
        : isAgencyHead
          ? "Je confirme l’exactitude des informations professionnelles déclarées et comprends que ce rôle est utilisé dans la simulation de développement."
        : "Je confirme l’exactitude des informations professionnelles déclarées. Je comprends que ce profil ne vérifie pas mon identité d’agent et ne donne aucun accès aux dossiers ou outils internes.";
  const completionMessage = isBeneficiary
    ? "Ton profil est prêt à démarrer le dossier FNE. Suzanne pourra te guider dans les démarches et le diagnostic, si tu choisis d’utiliser son aide."
    : profileType === "entrepreneur"
      ? "Ton projet est enregistré. Un conseiller pourra t’orienter vers les dispositifs correspondant à ta situation et à ton activité."
      : profileType === "recruiter"
        ? "Le profil de ton entreprise est enregistré pour préparer le suivi de ses recrutements."
        : isAgencyHead
          ? "Ton profil de chef d’agence est enregistré. Tu peux ouvrir ton espace de simulation."
        : "Ton profil professionnel est enregistré. Pour accéder à des outils ou dossiers internes, rapproche-toi des responsables habilités du FNE. Cette inscription ne donne aucun accès privilégié.";

  return (
    <main
      onClickCapture={handleClickCapture}
      className="min-h-screen bg-[#f5f4f1] px-4 py-5 text-[#111111] sm:px-7 sm:py-8"
    >
      <audio ref={audioRef} src="/effect/click.mp3" preload="auto" />
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] w-full max-w-3xl flex-col">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Retour à l’accueil FNE">
            <Image
              src="/logo.png"
              alt="FNE"
              width={102}
              height={123}
              className="h-12 w-auto object-contain"
              priority
            />
          </Link>
          {!isComplete && (
            <p className="text-sm text-[#656863] sm:text-base">
              Étape {step} sur 3
            </p>
          )}
        </header>

        {!isComplete && (
          <>
            <div
              className="mt-6 grid grid-cols-3 gap-2"
              role="group"
              aria-label={`Progression de l’onboarding : étape ${step} sur 3`}
            >
              {([1, 2, 3] as const).map((progressStep) => {
                const isReached = step >= progressStep;
                return (
                  <div
                    key={progressStep}
                    className="h-1.5 overflow-hidden rounded-full bg-[#deded9]"
                    role="progressbar"
                    aria-label={`Étape ${progressStep} sur 3`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={isReached ? 100 : 0}
                    aria-valuetext={
                      progressStep < step
                        ? "Terminée"
                        : progressStep === step
                          ? "En cours"
                          : "À venir"
                    }
                  >
                    <span
                      className="block h-full rounded-full bg-[#27c768] transition-[width] duration-300 ease-out motion-reduce:transition-none"
                      style={{ width: isReached ? "100%" : "0%" }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex-1">
              {step === 1 && (
                <section aria-labelledby="profile-type-title">
                  <p className="text-sm font-medium text-[#16854d]">
                    TON ESPACE FNE
                  </p>
                  <h1
                    id="profile-type-title"
                    className="mt-2 text-3xl font-normal tracking-tight sm:text-4xl"
                  >
                    Quel profil te correspond ?
                  </h1>
                  <p className="mt-2 max-w-xl text-base leading-7 text-[#666965]">
                    On adaptera les prochaines étapes à ton rôle dans le
                    parcours FNE.
                  </p>

                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    {profileOptions.map(({ value, agencyRole, label, description, Icon }) => {
                      const selected = profileType === value &&
                        (value !== "fne_agent" || (draft.fneAgencyRole ?? "advisor") === agencyRole);
                      return (
                      <button
                        key={agencyRole ? `${value}-${agencyRole}` : value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          updateProfileType(value);
                          if (agencyRole) updateDraft("fneAgencyRole", agencyRole);
                        }}
                        className={`flex min-h-28 w-full items-start gap-3 rounded-lg border-2 p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                          selected
                          ? "border-[#20ae5a] bg-[#e7f8ed]"
                            : "border-[#d3d8df] bg-white hover:border-[#42dc82]"
                        }`}
                      >
                        <span
                          className={`grid size-10 shrink-0 place-items-center rounded-full ${
                            selected
                              ? "bg-[#20ae5a] text-white"
                              : "bg-[#f0f2ef] text-[#42604d]"
                          }`}
                        >
                          {selected ? (
                            <Check size={20} aria-hidden="true" />
                          ) : (
                            <Icon size={20} aria-hidden="true" />
                          )}
                        </span>
                        <span>
                          <span className="block font-semibold">{label}</span>
                          <span className="mt-1 block text-sm leading-5 text-[#666965]">
                            {description}
                          </span>
                        </span>
                      </button>
                    );})}
                  </div>

                  <div className="mt-6 flex justify-end">
                    <Button
                      type="button"
                      onClick={() => void continueToProfile()}
                      disabled={isSaving}
                      className="h-12 bg-[#111111] px-6 text-white hover:bg-[#292929]"
                    >
                      {isSaving ? "Enregistrement…" : "Continuer"}
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                </section>
              )}

              {step === 2 && profileType && (
                <section aria-labelledby="profile-title">
                  <p className="text-sm font-medium text-[#16854d]">
                    {selectedProfileLabel.toLocaleUpperCase("fr")}
                  </p>
                  <h1
                    id="profile-title"
                    className="mt-2 text-3xl font-normal tracking-tight sm:text-4xl"
                  >
                    Quelques repères sur toi
                  </h1>
                  <p className="mt-2 max-w-xl text-base leading-7 text-[#666965]">
                    Les informations demandées changent selon ton profil. Tu
                    pourras reprendre ou modifier ton brouillon.
                  </p>

                  <div className="mt-6 flex items-center justify-between rounded-lg border border-[#d9ddd8] bg-white px-4 py-3">
                    <span className="text-sm text-[#555b56]">
                      Profil choisi :{" "}
                      <strong className="text-[#111111]">
                        {selectedProfileLabel}
                      </strong>
                    </span>
                    <Button
                      type="button"
                      variant="link"
                      onClick={() => setStep(1)}
                      className="h-auto px-1 text-[#087a49]"
                    >
                      Modifier
                    </Button>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <Field
                      id="firstName"
                      label="Prénom"
                      value={draft.firstName}
                      onChange={(value) => updateDraft("firstName", value)}
                    />
                    <Field
                      id="lastName"
                      label="Nom"
                      value={draft.lastName}
                      onChange={(value) => updateDraft("lastName", value)}
                    />
                    {profileType === "fne_agent" || isBeneficiary || profileType === "entrepreneur" ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="region">
                            {isBeneficiary || profileType === "entrepreneur"
                              ? "Région de rattachement FNE"
                              : "Région d’intervention"}
                          </Label>
                          <Select
                            value={draft.region ?? null}
                            onValueChange={updateFneRegion}
                          >
                            <SelectTrigger
                              id="region"
                              aria-required="true"
                              className="h-12 w-full rounded-md border-[#d3d8df] bg-white focus-visible:border-[#20ae5a] focus-visible:ring-[#20ae5a]/20"
                            >
                              <SelectValue placeholder="Choisis une région" />
                            </SelectTrigger>
                            <SelectContent
                              align="start"
                              className="bg-white text-[#111111]"
                            >
                              {fneRegions.map((region) => (
                                <SelectItem
                                  key={region}
                                  value={region}
                                  className="focus:bg-[#e7f8ed] focus:text-[#17643d]"
                                >
                                  {region}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="city">
                            {isBeneficiary || profileType === "entrepreneur"
                              ? "Ville de rattachement FNE"
                              : "Ville de l’agence"}
                          </Label>
                          <Select
                            value={draft.city ?? null}
                            onValueChange={updateFneCity}
                            disabled={!draft.region}
                          >
                            <SelectTrigger
                              id="city"
                              aria-required="true"
                              className="h-12 w-full rounded-md border-[#d3d8df] bg-white focus-visible:border-[#20ae5a] focus-visible:ring-[#20ae5a]/20"
                            >
                              <SelectValue placeholder="Choisis une ville" />
                            </SelectTrigger>
                            <SelectContent
                              align="start"
                              className="bg-white text-[#111111]"
                            >
                              {fneCities.map((city) => (
                                <SelectItem
                                  key={city}
                                  value={city}
                                  className="focus:bg-[#e7f8ed] focus:text-[#17643d]"
                                >
                                  {city}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs leading-5 text-[#68726b]">
                            {isBeneficiary || profileType === "entrepreneur"
                              ? "Les villes proposées correspondent aux zones desservies par les agences FNE."
                              : "Les villes proposées correspondent aux agences répertoriées pour cette région."}
                          </p>
                        </div>
                      </>
                    ) : (
                      <Field
                        id="city"
                        label="Ville"
                        value={draft.city}
                        onChange={(value) => updateDraft("city", value)}
                      />
                    )}

                    {isBeneficiary ? (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="fneRequestedSpecialty">Accompagnement souhaité</Label>
                          <select id="fneRequestedSpecialty" value={draft.fneRequestedSpecialty ?? "orientation"}
                            onChange={(event) => {
                              const value = event.target.value;
                              if (value === "orientation" || value === "cadres" || value === "competences") updateDraft("fneRequestedSpecialty", value);
                            }}
                            className="h-12 w-full rounded-md border border-[#d3d8df] bg-white px-3">
                            <option value="orientation">Orientation et placement</option>
                            <option value="cadres">Accompagnement Bureau Cadres</option>
                            <option value="competences">Évaluation des compétences</option>
                          </select>
                        </div>
                        <Field
                          id="diploma"
                          label="Diplôme ou formation (facultatif)"
                          value={draft.diploma}
                          onChange={(value) => updateDraft("diploma", value)}
                          required={false}
                          maxLength={150}
                        />
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="targetRole">Poste recherché</Label>
                          <Select
                            value={draft.targetRole ?? null}
                            onValueChange={(value) => {
                              const selectedRole = beneficiaryTargetRoles.find(
                                (role) => role === value,
                              );
                              if (!selectedRole) return;

                              updateDraft("targetRole", selectedRole);
                              if (selectedRole !== "Autre") {
                                updateDraft("customTargetRole", "");
                              }
                            }}
                          >
                            <SelectTrigger
                              id="targetRole"
                              aria-required="true"
                              className="h-12 w-full rounded-md border-[#d3d8df] bg-white focus-visible:border-[#20ae5a] focus-visible:ring-[#20ae5a]/20"
                            >
                              <SelectValue placeholder="Choisis le poste qui t’intéresse" />
                            </SelectTrigger>
                            <SelectContent
                              align="start"
                              className="bg-white text-[#111111]"
                            >
                              {beneficiaryTargetRoles.map((role) => (
                                <SelectItem
                                  key={role}
                                  value={role}
                                  className="focus:bg-[#e7f8ed] focus:text-[#17643d]"
                                >
                                  {role}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {draft.targetRole === "Autre" && (
                            <div className="space-y-2 pt-2">
                              <Label htmlFor="customTargetRole">
                                Précise le métier recherché
                              </Label>
                              <Input
                                id="customTargetRole"
                                value={draft.customTargetRole ?? ""}
                                maxLength={120}
                                onChange={(event) =>
                                  updateDraft(
                                    "customTargetRole",
                                    event.target.value,
                                  )
                                }
                                className="h-12 border-[#d3d8df] bg-white"
                                required
                              />
                            </div>
                          )}
                          <p className="text-sm text-[#666965]">
                            Choisis un métier proposé aux bénéficiaires de la FNE.
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        {profileType === "entrepreneur" ? (
                          <>
                            <Field
                              id="projectName"
                              label="Nom de l’activité (facultatif)"
                              value={draft.projectName ?? draft.organizationName}
                              onChange={(value) =>
                                updateDraft("projectName", value)
                              }
                              maxLength={160}
                              required={false}
                            />
                            <div className="space-y-2">
                              <Label htmlFor="entrepreneurStage">
                                Où en es-tu dans ton projet ?
                              </Label>
                              <Select
                                value={draft.entrepreneurStage ?? null}
                                onValueChange={(value) => {
                                  const selectedStage = entrepreneurStages.find(
                                    (stage) => stage === value,
                                  );
                                  if (selectedStage) {
                                    updateDraft(
                                      "entrepreneurStage",
                                      selectedStage,
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger
                                  id="entrepreneurStage"
                                  aria-required="true"
                                  className="h-12 w-full rounded-md border-[#d3d8df] bg-white focus-visible:border-[#20ae5a] focus-visible:ring-[#20ae5a]/20"
                                >
                                  <SelectValue placeholder="Choisis l’avancement de ton activité" />
                                </SelectTrigger>
                                <SelectContent
                                  align="start"
                                  className="bg-white text-[#111111]"
                                >
                                  {entrepreneurStages.map((stage) => (
                                    <SelectItem
                                      key={stage}
                                      value={stage}
                                      className="focus:bg-[#e7f8ed] focus:text-[#17643d]"
                                    >
                                      {entrepreneurStageLabels[stage]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <Field
                              id="sector"
                              label="Secteur envisagé"
                              value={draft.sector}
                              onChange={(value) => updateDraft("sector", value)}
                              placeholder="Ex. agriculture, élevage, services…"
                            />
                          </>
                        ) : profileType === "recruiter" ? (
                          <>
                            <Field
                              id="organizationName"
                              label="Nom de l’entreprise"
                              value={draft.organizationName}
                              onChange={(value) =>
                                updateDraft("organizationName", value)
                              }
                              maxLength={160}
                            />
                            <Field
                              id="position"
                              label="Ta fonction dans l’entreprise"
                              value={draft.position}
                              onChange={(value) => updateDraft("position", value)}
                            />
                            <Field
                              id="sector"
                              label="Secteur d’activité"
                              value={draft.sector}
                              onChange={(value) => updateDraft("sector", value)}
                            />
                          </>
                        ) : (
                          <>
                            <div className="space-y-2">
                              <Label htmlFor="organizationName">
                                Agence FNE
                              </Label>
                              <Select
                                value={draft.organizationName ?? null}
                                onValueChange={(value) => {
                                  const agency = fneAgencies.find(
                                    (candidate) => candidate.name === value,
                                  );
                                  if (agency) {
                                    updateDraft(
                                      "organizationName",
                                      agency.name,
                                    );
                                  }
                                }}
                                disabled={!draft.city}
                              >
                                <SelectTrigger
                                  id="organizationName"
                                  aria-required="true"
                                  className="h-12 w-full rounded-md border-[#d3d8df] bg-white focus-visible:border-[#20ae5a] focus-visible:ring-[#20ae5a]/20"
                                >
                                  <SelectValue placeholder="Choisis une agence" />
                                </SelectTrigger>
                                <SelectContent
                                  align="start"
                                  className="bg-white text-[#111111]"
                                >
                                  {fneAgencies.map((agency) => (
                                    <SelectItem
                                      key={agency.name}
                                      value={agency.name}
                                      className="focus:bg-[#e7f8ed] focus:text-[#17643d]"
                                    >
                                      {agency.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <p className="text-xs leading-5 text-[#68726b]">
                                {fneAgencies.length > 1
                                  ? "Plusieurs agences correspondent à cette ville."
                                  : "L’agence est proposée à partir de la ville choisie."}
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="fneAgencyRole">Rôle dans l’agence</Label>
                              <select id="fneAgencyRole" className="h-12 w-full rounded-md border bg-white px-3"
                                value={draft.fneAgencyRole ?? "advisor"} onChange={(event) => {
                                  const role = event.currentTarget.value as "advisor" | "head";
                                  updateDraft("fneAgencyRole", role);
                                  if (role === "head") {
                                    updateDraft("fneAdvisorType", undefined);
                                    updateDraft("fneAdvisorSpecialties", []);
                                  }
                                }}>
                                <option value="advisor">Agent ou conseiller FNE</option>
                                <option value="head">Chef d’agence FNE</option>
                              </select>
                            </div>
                            {draft.fneAgencyRole !== "head" && <>
                            <div className="space-y-2">
                              <Label htmlFor="fneAdvisorType">
                                Type de fonction au FNE
                              </Label>
                              <Select
                                value={draft.fneAdvisorType ?? null}
                                onValueChange={(value) => {
                                  const advisorType = fneAdvisorTypes.find(
                                    (candidate) => candidate === value,
                                  );
                                  if (advisorType) {
                                    updateDraft("fneAdvisorType", advisorType);
                                    const previous = specialtyForAdvisorType(draft.fneAdvisorType);
                                    const selected = specialtyForAdvisorType(advisorType);
                                    const specialties = (draft.fneAdvisorSpecialties ?? []).filter((item) => item !== previous);
                                    updateDraft("fneAdvisorSpecialties", selected ? [...new Set([...specialties, selected])] : specialties);
                                    if (
                                      advisorType !== "Autre fonction au FNE"
                                    ) {
                                      updateDraft("position", undefined);
                                    }
                                  }
                                }}
                              >
                                <SelectTrigger
                                  id="fneAdvisorType"
                                  aria-required="true"
                                  className="h-12 w-full rounded-md border-[#d3d8df] bg-white focus-visible:border-[#20ae5a] focus-visible:ring-[#20ae5a]/20"
                                >
                                  <SelectValue placeholder="Choisis ton type de fonction" />
                                </SelectTrigger>
                                <SelectContent
                                  align="start"
                                  className="bg-white text-[#111111]"
                                >
                                  {fneAdvisorTypes.map((advisorType) => (
                                    <SelectItem
                                      key={advisorType}
                                      value={advisorType}
                                      className="focus:bg-[#e7f8ed] focus:text-[#17643d]"
                                    >
                                      {advisorType}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <p className="text-xs leading-5 text-[#68726b]">
                                Les choix comprennent des fonctions et des spécialités d’accompagnement
                                spécialisés présentés par le FNE.
                              </p>
                            </div>
                            <fieldset className="space-y-2">
                              <legend className="font-medium">Spécialités d’accompagnement</legend>
                              {fneAdvisorSpecialties.map((specialty) => (
                                <label key={specialty} className="flex items-center gap-2 text-sm">
                                  <input type="checkbox" checked={specialtyForAdvisorType(draft.fneAdvisorType) === specialty || (draft.fneAdvisorSpecialties?.includes(specialty) ?? false)} disabled={specialtyForAdvisorType(draft.fneAdvisorType) === specialty}
                                    onChange={(event) => {
                                      const current = draft.fneAdvisorSpecialties ?? [];
                                      updateDraft("fneAdvisorSpecialties", event.target.checked ? [...current, specialty] : current.filter((item) => item !== specialty));
                                    }} />
                                  {({ orientation: "Orientation et placement", cadres: "Bureau Cadres", competences: "Évaluation des compétences", entrepreneuriat: "Entrepreneuriat et CIIEJ", agropastoral: "Accompagnement agro-pastoral", microentreprise: "Micro-entreprises" })[specialty]}
                                </label>
                              ))}
                            </fieldset>

                            {draft.fneAdvisorType ===
                              "Autre fonction au FNE" && (
                              <div className="space-y-2">
                                <Label htmlFor="otherFneFunction">Fonction au FNE</Label>
                                <select id="otherFneFunction" value={draft.position ?? ""}
                                  onChange={(event) => updateDraft("position", event.target.value)}
                                  className="h-12 w-full rounded-md border border-[#d3d8df] bg-white px-3">
                                  <option value="">Choisir une fonction</option>
                                  {draft.position && !fneOtherFunctions.some((item) => item === draft.position) ? <option value={draft.position}>{draft.position}</option> : null}
                                  {fneOtherFunctions.map((functionName) => <option key={functionName} value={functionName}>{functionName}</option>)}
                                </select>
                              </div>
                            )}
                            </>}
                          </>
                        )}
                      </>
                    )}
                  </div>

                  <div className="mt-7">
                    <Label htmlFor="skillInput">{skillLabels[profileType]}</Label>
                    <div className="mt-2 flex gap-2">
                      <Input
                        id="skillInput"
                        value={tagInput}
                        onChange={(event) => setTagInput(event.target.value)}
                        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            addSkills(tagInput);
                          }
                        }}
                        placeholder="Saisis un élément, puis ajoute-le"
                        className="h-11 border-[#d3d8df] bg-white"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => addSkills(tagInput)}
                        disabled={!tagInput.trim()}
                        className="h-11 border-[#d3d8df] bg-white px-4"
                      >
                        <Plus aria-hidden="true" />
                        Ajouter
                      </Button>
                    </div>

                    {draft.skills && draft.skills.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-2" aria-label={skillLabels[profileType]}>
                        {draft.skills.map((skill) => (
                          <li
                            key={skill}
                            className="inline-flex items-center gap-1 rounded-full bg-[#e4f8eb] py-1 pl-3 pr-1 text-sm font-medium text-[#17643d]"
                          >
                            <span>{skill}</span>
                            <button
                              type="button"
                              aria-label={`Retirer ${skill}`}
                              onClick={() =>
                                updateDraft(
                                  "skills",
                                  (draft.skills ?? []).filter(
                                    (value) => value !== skill,
                                  ),
                                )
                              }
                              className="grid size-6 place-items-center rounded-full text-[#17643d] hover:bg-[#c8efd5] focus-visible:outline-2 focus-visible:outline-[#17643d]"
                            >
                              <X size={14} aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2">
                      {skillSuggestions[profileType]
                        .filter(
                          (suggestion) =>
                            !draft.skills?.some(
                              (skill) =>
                                skill.toLocaleLowerCase() ===
                                suggestion.toLocaleLowerCase(),
                            ),
                        )
                        .map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => addSkills(suggestion)}
                            className="rounded-full border border-[#9ed9b3] bg-white px-3 py-1 text-xs text-[#17643d] hover:bg-[#e4f8eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
                          >
                            + {suggestion}
                          </button>
                        ))}
                    </div>
                    <p className="mt-2 text-sm text-[#666965]">
                      Ajoute jusqu’à 12 éléments. Tu pourras les modifier plus tard.
                    </p>
                  </div>

                  <div className="mt-7 flex flex-col-reverse justify-between gap-3 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(1)}
                      disabled={isSaving}
                      className="h-11 border-[#d3d8df] bg-white"
                    >
                      <ArrowLeft aria-hidden="true" />
                      Retour
                    </Button>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isSaving}
                        onClick={() => void saveDraft(false, 2)}
                        className="h-12 border-[#d3d8df] bg-white"
                      >
                        Enregistrer pour plus tard
                      </Button>
                      <Button
                        type="button"
                        onClick={() => void continueToJourney()}
                        disabled={isSaving}
                        className="h-12 bg-[#111111] px-6 text-white hover:bg-[#292929]"
                      >
                        {isSaving ? "Enregistrement…" : "Continuer"}
                        <ArrowRight aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </section>
              )}

              {step === 3 && profileType && (
                <section aria-labelledby="journey-title">
                  <p className="text-sm font-medium text-[#16854d]">
                    DERNIÈRE ÉTAPE
                  </p>
                  <h1
                    id="journey-title"
                    className="mt-2 text-3xl font-normal tracking-tight sm:text-4xl"
                  >
                    Ton parcours commence ici
                  </h1>
                  <p className="mt-2 max-w-xl text-base leading-7 text-[#666965]">
                    Voici les prochaines étapes prévues pour{" "}
                    {selectedProfileLabel.toLocaleLowerCase("fr")}.
                  </p>

                  <div className="mt-6 rounded-xl border border-[#d3d8df] bg-white p-5 sm:p-6">
                    <h2 className="text-lg font-semibold">Comment ça va se passer</h2>
                    <ol className="mt-4 space-y-3">
                      {roleJourneys.map((journeyStep, index) => (
                        <li key={journeyStep} className="flex items-start gap-3">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#42dc82] text-sm font-semibold text-[#082c19]">
                            {index + 1}
                          </span>
                          <span className="pt-0.5 text-sm leading-6 text-[#4f5550]">
                            {journeyStep}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {isBeneficiary ? (
                    <>
                      <fieldset className="mt-6">
                        <legend className="mb-3 text-lg font-medium">
                          Ta situation actuelle
                        </legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {situationOptions.map(({ value, label, description }) => (
                            <button
                              key={value}
                              type="button"
                              aria-pressed={draft.situation === value}
                              onClick={() => updateDraft("situation", value)}
                              className={`flex min-h-16 w-full items-center gap-3 rounded-lg border-2 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                                draft.situation === value
                                  ? "border-[#20ae5a] bg-[#e7f8ed]"
                                  : "border-[#d3d8df] bg-white hover:border-[#42dc82]"
                              }`}
                            >
                              <span
                                className={`grid size-6 shrink-0 place-items-center rounded-full border ${
                                  draft.situation === value
                                    ? "border-[#20ae5a] bg-[#20ae5a] text-white"
                                    : "border-[#a9aea9]"
                                }`}
                              >
                                {draft.situation === value && (
                                  <Check size={14} aria-hidden="true" />
                                )}
                              </span>
                              <span>
                                <span className="block font-medium">{label}</span>
                                <span className="block text-sm text-[#666965]">
                                  {description}
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      </fieldset>

                      <fieldset className="mt-6">
                        <legend className="mb-3 text-lg font-medium">
                          Ton objectif principal
                        </legend>
                        <div className="flex flex-wrap gap-2">
                          {beneficiaryGoals.map((goal) => (
                            <button
                              key={goal}
                              type="button"
                              aria-pressed={draft.goal === goal}
                              onClick={() => {
                                updateDraft("goal", goal);
                                if (goal !== "Autre") updateDraft("customGoal", "");
                              }}
                              className={`min-h-10 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                                draft.goal === goal
                                  ? "border-[#20ae5a] bg-[#e4f8eb] text-[#17643d]"
                                  : "border-[#d3d8df] bg-white hover:border-[#42dc82]"
                              }`}
                            >
                              {goal}
                            </button>
                          ))}
                        </div>
                        {draft.goal === "Autre" && (
                          <div className="mt-3 max-w-md space-y-2">
                            <Label htmlFor="customGoal">
                              Précise ton objectif
                            </Label>
                            <Input
                              id="customGoal"
                              value={draft.customGoal ?? ""}
                              maxLength={100}
                              onChange={(event) =>
                                updateDraft("customGoal", event.target.value)
                              }
                              className="h-11 border-[#d3d8df] bg-white"
                            />
                          </div>
                        )}
                      </fieldset>

                      <fieldset className="mt-6">
                        <legend className="mb-3 text-lg font-medium">
                          Langue préférée pour Suzanne et les entretiens
                        </legend>
                        <div className="grid grid-cols-2 gap-3">
                          {(
                            [
                              ["fr", "Français"],
                              ["en", "English"],
                            ] as const
                          ).map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              aria-pressed={draft.language === value}
                              onClick={() => updateDraft("language", value)}
                              className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border-2 px-3 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                                draft.language === value
                                  ? "border-[#20ae5a] bg-[#e7f8ed]"
                                  : "border-[#d3d8df] bg-white hover:border-[#42dc82]"
                              }`}
                            >
                              <Languages size={18} aria-hidden="true" />
                              {label}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    </>
                  ) : !isAgencyHead && (
                    <fieldset className="mt-6">
                      <legend className="mb-3 text-lg font-medium">
                        Les sujets que tu souhaites suivre
                      </legend>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {focusOptions[profileType].map((area) => {
                          const selected = draft.focusAreas?.includes(area) ?? false;
                          return (
                            <button
                              key={area}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleFocusArea(area)}
                              className={`flex min-h-12 items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                                selected
                                  ? "border-[#20ae5a] bg-[#e7f8ed] text-[#17643d]"
                                  : "border-[#d3d8df] bg-white hover:border-[#42dc82]"
                              }`}
                            >
                              <span
                                className={`grid size-5 shrink-0 place-items-center rounded border ${
                                  selected
                                    ? "border-[#20ae5a] bg-[#20ae5a] text-white"
                                    : "border-[#a9aea9]"
                                }`}
                              >
                                {selected && (
                                  <Check size={13} aria-hidden="true" />
                                )}
                              </span>
                              {area}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}

                  {profileType === "entrepreneur" ? (
                    <div className="mt-6 rounded-lg border border-[#b8e9c9] bg-[#eaf9ef] p-4 text-sm leading-6 text-[#31513d]">
                      Suzanne peut t’aider à clarifier ton idée et les prochaines
                      étapes. L’orientation vers CIIEJ, MICROPAR, PADER ou un
                      autre dispositif dépendra de ton projet et des critères
                      vérifiés avec un conseiller FNE.
                    </div>
                  ) : profileType === "fne_agent" ? (
                    <div className="mt-6 rounded-lg border border-[#f1d59a] bg-[#fff8e8] p-4 text-sm leading-6 text-[#5b4822]">
                      <strong>Profil déclaratif.</strong>{" "}
                      {isAgencyHead
                        ? "En développement, ce rôle ouvre l’espace de simulation du chef d’agence. L’inscription ne vérifie pas ton identité professionnelle."
                        : "Le choix « Agent FNE » ne vérifie pas ton identité professionnelle. Les accès de production nécessitent une autorisation distincte."}
                    </div>
                  ) : null}

                  <form
                    onSubmit={(event) => void completeOnboarding(event)}
                    className="mt-6"
                  >
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#d3d8df] bg-white p-4 text-sm leading-6 text-[#34463b]">
                      <Checkbox
                        checked={draft.consent ?? false}
                        onCheckedChange={(checked) =>
                          updateDraft("consent", checked === true)
                        }
                        className="mt-1 data-[checked]:border-[#20ae5a] data-[checked]:bg-[#20ae5a]"
                      />
                      <span>{consentCopy}</span>
                    </label>

                    <div className="mt-5 rounded-lg border border-[#d9ddd8] bg-white p-4">
                      <p className="text-sm font-semibold">Ton récapitulatif</p>
                      <p className="mt-2 text-sm text-[#5b625e]">
                        {selectedProfileLabel} · {draft.city || "Ville à préciser"}
                        {draft.organizationName
                          ? ` · ${draft.organizationName}`
                          : ""}
                        {draft.position && profileType !== "fne_agent"
                          ? ` · ${draft.position}`
                          : ""}
                        {profileType === "fne_agent" && !isAgencyHead &&
                        draft.fneAdvisorType
                          ? ` · ${draft.fneAdvisorType}`
                          : ""}
                      </p>
                      {draft.skills && draft.skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {draft.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-[#e4f8eb] px-3 py-1 text-xs font-medium text-[#17643d]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setStep(2)}
                        disabled={isSaving}
                        className="h-11 border-[#d3d8df] bg-white"
                      >
                        <ArrowLeft aria-hidden="true" />
                        Retour
                      </Button>
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isSaving}
                          onClick={() => void saveDraft(false, 3)}
                          className="h-12 border-[#d3d8df] bg-white"
                        >
                          Enregistrer pour plus tard
                        </Button>
                        <Button
                          type="submit"
                          disabled={isSaving}
                          className="h-12 bg-[#111111] px-6 text-white hover:bg-[#292929]"
                        >
                          {isSaving ? "Enregistrement…" : "Terminer mon profil"}
                          <ArrowRight aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </form>
                </section>
              )}
            </div>
          </>
        )}

        {isComplete && profileType && (
          <section className="my-auto py-12" aria-labelledby="complete-title">
            <div className="mx-auto max-w-xl text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#e4f8eb] text-[#087a49]">
                <Check size={30} aria-hidden="true" />
              </span>
              <p className="mt-6 text-sm font-semibold tracking-wide text-[#16854d] uppercase">
                Profil enregistré
              </p>
              <h1
                id="complete-title"
                className="mt-2 text-3xl font-normal tracking-tight sm:text-4xl"
              >
                Bienvenue, {draft.firstName}.
              </h1>
              <p className="mt-4 text-base leading-7 text-[#626762]">
                {completionMessage}
              </p>

              <div className="mt-8 rounded-xl border border-[#d9ddd8] bg-white p-5 text-left">
                <h2 className="font-semibold">{selectedProfileLabel}</h2>
                <p className="mt-1 text-[#5b625e]">
                  {isBeneficiary
                    ? selectedTargetRole || "Poste à préciser"
                    : profileType === "entrepreneur"
                      ? draft.organizationName ||
                        (draft.entrepreneurStage
                          ? entrepreneurStageLabels[draft.entrepreneurStage]
                          : "Projet à préciser")
                      : draft.organizationName}
                </p>
                {profileType === "entrepreneur" && draft.sector && (
                  <p className="mt-1 text-sm text-[#666965]">
                    Secteur : {draft.sector}
                  </p>
                )}
                {isBeneficiary && selectedGoal && (
                  <p className="mt-1 text-sm text-[#666965]">
                    Objectif : {selectedGoal}
                  </p>
                )}
                {draft.city && (
                  <p className="mt-1 text-sm text-[#666965]">
                    {draft.city}
                    {draft.region ? ` · ${draft.region}` : ""}
                  </p>
                )}
                {profileType === "fne_agent" && draft.fneAdvisorType && (
                  <p className="mt-1 text-sm text-[#666965]">
                    Fonction : {draft.fneAdvisorType}
                    {draft.position ? ` · ${draft.position}` : ""}
                  </p>
                )}
              </div>

              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={() => {
                    setIsComplete(false);
                    setStep(1);
                  }}
                  variant="outline"
                  className="h-11 border-[#d3d8df] bg-white"
                >
                  Modifier mon profil
                </Button>
                {isBeneficiary ? (
                  <Link
                    href={workspacePaths.beneficiary}
                    data-click-sound
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#111111] px-5 text-sm font-medium text-white hover:bg-[#292929] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d]"
                  >
                    Voir les prochaines étapes
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <Button
                    render={<Link href="/" data-click-sound />}
                    nativeButton={false}
                    className="h-11 bg-[#111111] px-5 text-white hover:bg-[#292929]"
                  >
                    Retour à l’accueil
                  </Button>
                )}
              </div>
            </div>
          </section>
        )}

        <div className="mt-5 min-h-7 text-center">
          {error && (
            <p className="text-sm text-[#b42318]" role="alert">
              {error}
            </p>
          )}
          {savedNotice && (
            <p className="text-sm text-[#16854d]" role="status">
              {savedNotice}
            </p>
          )}
          {soundError && (
            <p className="text-xs text-[#666965]" role="status">
              {soundError}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  required = true,
  maxLength = 120,
  placeholder,
}: {
  id: string;
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        required={required}
        placeholder={placeholder}
        className="h-12 border-[#d3d8df] bg-white"
      />
    </div>
  );
}
