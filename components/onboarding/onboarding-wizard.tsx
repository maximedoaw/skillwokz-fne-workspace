"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Check,
  GraduationCap,
  Languages,
  Plus,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  isOnboardingComplete,
  type BeneficiarySituation,
  type OnboardingDraft,
  type ProfileType,
} from "@/lib/onboarding";

type OnboardingWizardProps = {
  initialData: OnboardingDraft;
  initialCompleted: boolean;
  userName: string;
};

type OnboardingStep = 1 | 2 | 3;

const profileOptions: {
  value: ProfileType;
  label: string;
  description: string;
  Icon: typeof UserRound;
}[] = [
  {
    value: "beneficiary",
    label: "Chercheur ou chercheuse d’emploi",
    description: "Préparer mon dossier, mon diagnostic et mon parcours.",
    Icon: UserRound,
  },
  {
    value: "fne_advisor",
    label: "Conseiller ou agent FNE",
    description: "Examiner les dossiers et accompagner les bénéficiaires.",
    Icon: ShieldCheck,
  },
  {
    value: "recruiter",
    label: "Entreprise ou recruteur",
    description: "Présenter mes besoins et suivre les recrutements.",
    Icon: BriefcaseBusiness,
  },
  {
    value: "training_center",
    label: "Centre de formation",
    description: "Présenter mes formations et suivre les apprenants.",
    Icon: GraduationCap,
  },
  {
    value: "agency_manager",
    label: "Responsable d’agence ou régional",
    description: "Piloter l’activité et suivre les indicateurs de mon périmètre.",
    Icon: Building2,
  },
  {
    value: "central_admin",
    label: "Administration centrale",
    description: "Gérer les référentiels, les programmes et le pilotage national.",
    Icon: Users,
  },
];

const profileLabels: Record<ProfileType, string> = {
  beneficiary: "Bénéficiaire FNE",
  fne_advisor: "Agent ou conseiller FNE",
  recruiter: "Entreprise ou recruteur",
  training_center: "Centre de formation",
  agency_manager: "Responsable d’agence ou régional",
  central_admin: "Administration centrale",
};

const situationOptions: {
  value: BeneficiarySituation;
  label: string;
  description: string;
}[] = [
  {
    value: "young_graduate",
    label: "Étudiant ou jeune diplômé",
    description: "Je cherche un premier emploi ou un stage",
  },
  {
    value: "job_seeker",
    label: "En recherche d’emploi",
    description: "J’ai de l’expérience, je cherche un poste",
  },
  {
    value: "career_change",
    label: "En reconversion",
    description: "Je veux changer de métier",
  },
];

const beneficiaryGoals = [
  "Trouver un emploi",
  "Trouver un stage",
  "Suivre une formation",
  "Me reconvertir",
  "Autre",
];

const focusOptions: Record<Exclude<ProfileType, "beneficiary">, string[]> = {
  fne_advisor: [
    "Examen des dossiers",
    "Diagnostic et entretiens",
    "Orientation professionnelle",
    "Suivi de l’insertion",
  ],
  recruiter: [
    "Recrutement en CDI ou CDD",
    "Stages et alternance",
    "Présélection de candidats",
    "Suivi des recrutements",
  ],
  training_center: [
    "Formations qualifiantes",
    "Certifications",
    "Apprentissage",
    "Suivi des apprenants",
  ],
  agency_manager: [
    "Délais de traitement",
    "Résultats d’insertion",
    "Répartition de l’activité",
    "Suivi des programmes",
  ],
  central_admin: [
    "Référentiels métiers et formations",
    "Programmes nationaux",
    "Indicateurs nationaux",
    "Rôles et permissions",
  ],
};

const skillLabels: Record<ProfileType, string> = {
  beneficiary: "Compétences repérées",
  fne_advisor: "Domaines d’accompagnement",
  recruiter: "Compétences recherchées",
  training_center: "Domaines de formation",
  agency_manager: "Axes de pilotage",
  central_admin: "Périmètres d’intervention",
};

const skillSuggestions: Record<ProfileType, string[]> = {
  beneficiary: ["Communication", "Bureautique", "Vente", "Informatique"],
  fne_advisor: ["Accueil", "Orientation", "Entretiens", "Suivi de dossiers"],
  recruiter: ["Relation client", "Commerce", "Logistique", "Informatique"],
  training_center: ["Informatique", "Gestion", "Logistique", "Langues"],
  agency_manager: ["Traitement des dossiers", "Formation", "Insertion", "Délais"],
  central_admin: ["Programmes", "Référentiels", "Statistiques", "Permissions"],
};

const actorJourneys: Record<ProfileType, string[]> = {
  beneficiary: [
    "Compléter progressivement mon dossier FNE.",
    "Faire mon diagnostic avec Suzan, en texte ou à l’oral.",
    "Échanger avec un agent, puis consulter mes pistes et mon suivi.",
  ],
  fne_advisor: [
    "Examiner les dossiers et les pièces de mon périmètre.",
    "Demander un complément ou préparer un entretien.",
    "Décider et orienter le bénéficiaire avec un suivi humain.",
  ],
  recruiter: [
    "Décrire les besoins et publier les offres de mon entreprise.",
    "Examiner les profils accessibles selon les permissions.",
    "Suivre les candidatures et renseigner les résultats.",
  ],
  training_center: [
    "Présenter les formations, prérequis et compétences visées.",
    "Recevoir les orientations ou inscriptions concernées.",
    "Suivre les apprenants et transmettre les résultats utiles.",
  ],
  agency_manager: [
    "Consulter les indicateurs de mon agence ou de ma région.",
    "Repérer les retards, blocages et besoins opérationnels.",
    "Organiser le suivi sans remplacer l’agent dans ses décisions.",
  ],
  central_admin: [
    "Gérer les programmes, rôles, permissions et référentiels.",
    "Superviser les intégrations et le fonctionnement des services.",
    "Suivre les indicateurs nationaux et auditer les accès.",
  ],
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
  const [draft, setDraft] = useState<OnboardingDraft>({
    ...emptyDraft,
    ...initialData,
    firstName: initialData.firstName ?? fallbackName[0] ?? "",
    lastName: initialData.lastName ?? fallbackName.slice(1).join(" "),
  });
  const [step, setStep] = useState<OnboardingStep>(
    initialData.step ?? (initialData.profileType ? 2 : 1),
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
      () => setSoundError("Le son de sélection n’a pas pu être lu."),
    );
  }

  function handleClickCapture(event: MouseEvent<HTMLElement>) {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('button, [role="button"], [role="checkbox"], a[data-click-sound]')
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
    if (!profileType) {
      setError("Choisis le profil qui correspond à ton rôle.");
      return;
    }

    if (await saveDraft(false, 2)) setStep(2);
  }

  async function continueToJourney() {
    if (
      !draft.firstName?.trim() ||
      !draft.lastName?.trim() ||
      !draft.city?.trim()
    ) {
      setError("Renseigne ton prénom, ton nom et ta ville.");
      return;
    }

    if (profileType && profileType !== "beneficiary") {
      if (!draft.organizationName?.trim() || !draft.position?.trim()) {
        setError("Renseigne ton organisation et ta fonction.");
        return;
      }

      if (
        (profileType === "recruiter" || profileType === "training_center") &&
        !draft.sector?.trim()
      ) {
        setError("Précise le secteur d’activité de ton organisation.");
        return;
      }

      if (profileType === "agency_manager" && !draft.region?.trim()) {
        setError("Précise la région suivie.");
        return;
      }
    }

    if (await saveDraft(false, 3)) setStep(3);
  }

  async function completeOnboarding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isOnboardingComplete(draft)) {
      setError(
        profileType === "beneficiary"
          ? "Complète ta situation, ton objectif, ta langue et ton accord de partage."
          : "Sélectionne tes priorités et confirme les informations avant de terminer.",
      );
      return;
    }

    if (await saveDraft(true, 3)) router.refresh();
  }

  function updateProfileType(value: ProfileType) {
    if (profileType === value) return;

    const keepLegacyBeneficiaryData = !profileType && value === "beneficiary";
    setDraft((current) => ({
      ...current,
      profileType: value,
      step: 1,
      situation: keepLegacyBeneficiaryData ? current.situation : undefined,
      goal: keepLegacyBeneficiaryData ? current.goal : undefined,
      customGoal: keepLegacyBeneficiaryData ? current.customGoal : undefined,
      language: keepLegacyBeneficiaryData ? current.language : undefined,
      diploma: keepLegacyBeneficiaryData ? current.diploma : undefined,
      targetRole: keepLegacyBeneficiaryData ? current.targetRole : undefined,
      organizationName: undefined,
      position: undefined,
      sector: undefined,
      region: undefined,
      skills: keepLegacyBeneficiaryData ? current.skills ?? [] : [],
      focusAreas: [],
      consent: false,
    }));
    setIsComplete(false);
    setSavedNotice("");
    setError("");
  }

  const selectedGoal = draft.goal === "Autre" ? draft.customGoal : draft.goal;
  const isBeneficiary = profileType === "beneficiary";
  const organizationLabel =
    profileType === "fne_advisor" || profileType === "agency_manager"
      ? "Agence"
      : profileType === "central_admin"
        ? "Direction ou service"
        : "Organisation";
  const roleJourneys = profileType ? actorJourneys[profileType] : [];
  const consentCopy = isBeneficiary
    ? "J’accepte que mon profil et mon diagnostic soient partagés avec mon agent FNE pour m’accompagner."
    : "Je confirme être autorisé(e) à renseigner ces informations. Je comprends que le choix de ce profil ne donne pas automatiquement accès aux fonctions internes ou aux dossiers.";
  const completionMessage = isBeneficiary
    ? "Ton profil est prêt à démarrer le dossier FNE. Suzan pourra te guider dans les démarches et le diagnostic, si tu choisis d’utiliser son aide."
    : "Ton profil est enregistré. Les accès partenaires ou les habilitations internes devront être vérifiés et attribués séparément.";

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
              src="/logo.jpg"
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
              aria-label={`Étape ${step} sur 3`}
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={3}
              aria-valuenow={step}
            >
              {[1, 2, 3].map((segment) => (
                <span
                  key={segment}
                  className={`h-1.5 rounded-full ${
                    segment <= step ? "bg-[#27c768]" : "bg-[#deded9]"
                  }`}
                />
              ))}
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
                    {profileOptions.map(({ value, label, description, Icon }) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={profileType === value}
                        onClick={() => updateProfileType(value)}
                        className={`flex min-h-28 w-full items-start gap-3 rounded-lg border-2 p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                          profileType === value
                            ? "border-[#111111] bg-[#e7f8ed]"
                            : "border-[#d3d8df] bg-white hover:border-[#42dc82]"
                        }`}
                      >
                        <span
                          className={`grid size-10 shrink-0 place-items-center rounded-full ${
                            profileType === value
                              ? "bg-[#20ae5a] text-white"
                              : "bg-[#f0f2ef] text-[#42604d]"
                          }`}
                        >
                          {profileType === value ? (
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
                    ))}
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
                    {profileLabels[profileType].toLocaleUpperCase("fr")}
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
                        {profileLabels[profileType]}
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
                    <Field
                      id="city"
                      label="Ville"
                      value={draft.city}
                      onChange={(value) => updateDraft("city", value)}
                    />

                    {isBeneficiary ? (
                      <>
                        <Field
                          id="diploma"
                          label="Diplôme ou formation (facultatif)"
                          value={draft.diploma}
                          onChange={(value) => updateDraft("diploma", value)}
                          required={false}
                          maxLength={150}
                        />
                        <div className="sm:col-span-2">
                          <Field
                            id="targetRole"
                            label="Métier visé (facultatif)"
                            value={draft.targetRole}
                            onChange={(value) => updateDraft("targetRole", value)}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <Field
                          id="organizationName"
                          label={
                            profileType === "recruiter" ||
                            profileType === "training_center"
                              ? "Nom de l’organisation"
                              : `${organizationLabel} de rattachement`
                          }
                          value={draft.organizationName}
                          onChange={(value) =>
                            updateDraft("organizationName", value)
                          }
                          maxLength={160}
                        />
                        <Field
                          id="position"
                          label="Ta fonction"
                          value={draft.position}
                          onChange={(value) => updateDraft("position", value)}
                        />
                        {(profileType === "recruiter" ||
                          profileType === "training_center") && (
                          <Field
                            id="sector"
                            label="Secteur d’activité"
                            value={draft.sector}
                            onChange={(value) => updateDraft("sector", value)}
                          />
                        )}
                        {profileType === "agency_manager" && (
                          <Field
                            id="region"
                            label="Région suivie"
                            value={draft.region}
                            onChange={(value) => updateDraft("region", value)}
                          />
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
                    {profileLabels[profileType].toLocaleLowerCase("fr")}.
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
                        <div className="grid gap-3">
                          {situationOptions.map(({ value, label, description }) => (
                            <button
                              key={value}
                              type="button"
                              aria-pressed={draft.situation === value}
                              onClick={() => updateDraft("situation", value)}
                              className={`flex min-h-16 w-full items-center gap-3 rounded-lg border-2 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] ${
                                draft.situation === value
                                  ? "border-[#111111] bg-[#e7f8ed]"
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
                                  ? "border-[#111111] bg-[#111111] text-white"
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
                          Langue préférée pour Suzan et les entretiens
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
                                  ? "border-[#111111] bg-[#e7f8ed]"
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
                  ) : (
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

                  {profileType === "beneficiary" ? (
                    <div className="mt-6 rounded-lg border border-[#b8e9c9] bg-[#eaf9ef] p-4 text-sm leading-6 text-[#31513d]">
                      <strong>Suzan est facultative.</strong> Elle peut t’aider
                      à comprendre les étapes et conduire ton diagnostic. Tu
                      pourras relire et corriger sa synthèse avant le partage.
                    </div>
                  ) : profileType === "fne_advisor" ||
                    profileType === "agency_manager" ||
                    profileType === "central_admin" ? (
                    <div className="mt-6 rounded-lg border border-[#d3d8df] bg-white p-4 text-sm leading-6 text-[#4f5550]">
                      Suzan peut assister les agents sur les informations
                      auxquelles ils sont autorisés à accéder. Ses synthèses et
                      alertes restent à vérifier; les décisions sensibles
                      restent humaines. Le profil choisi ne t’accorde pas
                      d’habilitation.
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
                        {profileLabels[profileType]} · {draft.city || "Ville à préciser"}
                        {draft.organizationName
                          ? ` · ${draft.organizationName}`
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
                <h2 className="font-semibold">{profileLabels[profileType]}</h2>
                <p className="mt-1 text-[#5b625e]">
                  {isBeneficiary ? selectedGoal || "Objectif à préciser" : draft.organizationName}
                </p>
                {draft.city && (
                  <p className="mt-1 text-sm text-[#666965]">
                    {draft.city}
                    {draft.region ? ` · ${draft.region}` : ""}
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
                    href="/parcours-fne"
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
}: {
  id: string;
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  required?: boolean;
  maxLength?: number;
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
        className="h-12 border-[#d3d8df] bg-white"
      />
    </div>
  );
}
