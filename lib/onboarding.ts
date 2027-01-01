import { z } from "zod";

export const profileTypes = [
  "beneficiary",
  "entrepreneur",
  "recruiter",
  "fne_agent",
] as const;

export const situations = [
  "young_graduate",
  "first_job",
  "job_seeker",
  "career_change",
  "experienced_professional",
  "returning_diaspora",
  "rural_job_seeker",
  "adapted_support",
] as const;

export const entrepreneurStages = ["idea", "preparing", "operating"] as const;

export const fneRegions = [
  "Adamaoua",
  "Centre",
  "Est",
  "Extrême-Nord",
  "Littoral",
  "Nord",
  "Nord-Ouest",
  "Ouest",
  "Sud",
  "Sud-Ouest",
] as const;

export const fneAgencyDirectory = [
  {
    region: "Adamaoua",
    city: "Ngaoundéré",
    name: "Agence de Ngaoundéré",
    address: "Camp fonctionnaire",
    phone: "222 25 11 41",
  },
  {
    region: "Centre",
    city: "Yaoundé",
    name: "Agence Centrale",
    address: "Quartier Fouda (face Jouvence Hôtel)",
    phone: "222 23 00 62 - 222 23 41 34",
  },
  {
    region: "Centre",
    city: "Yaoundé",
    name: "Agence de Mvolyé",
    address: "À côté de Shell Nsimeyong",
    phone: "222 31 18 88",
  },
  {
    region: "Centre",
    city: "Bafia",
    name: "Agence de Bafia",
    address: "En face de la Préfecture",
    phone: "222 28 51 79",
  },
  {
    region: "Est",
    city: "Bertoua",
    name: "Agence de Bertoua",
    address: "Quartier Mokolo",
    phone: "222 24 23 34 - 242 72 66 35",
  },
  {
    region: "Extrême-Nord",
    city: "Maroua",
    name: "Agence de Maroua",
    address: "Rue ancien CIMENCAM",
    phone: "679 31 00 03 - 696 54 51 16 - 662 72 45 45",
  },
  {
    region: "Littoral",
    city: "Douala",
    name: "Agence de Bonabéri",
    address: "Derrière la Sous-préfecture de Bonassama",
    phone: "233 39 77 62",
  },
  {
    region: "Littoral",
    city: "Douala",
    name: "Agence de Douala Bali",
    address: "3, rue Douala Manga Bell (Sonel Koumassi)",
    phone: "233 43 26 51 - 233 43 26 60",
  },
  {
    region: "Littoral",
    city: "Douala",
    name: "Agence de Douala Bassa",
    address: "Bellavie Ndokoti",
    phone: "233 41 33 21",
  },
  {
    region: "Littoral",
    city: "Nkongsamba",
    name: "Agence de Nkongsamba",
    address: "À côté de la Préfecture",
    phone: "6 77 67 01 38",
  },
  {
    region: "Nord",
    city: "Garoua",
    name: "Agence de Garoua",
    address: "Quartier du Plateau - Bâtiment Inspection du Travail",
    phone: "222 27 12 47",
  },
  {
    region: "Nord-Ouest",
    city: "Bamenda",
    name: "Agence de Bamenda",
    address: "Quartier Old Town",
    phone: "233 36 17 68",
  },
  {
    region: "Ouest",
    city: "Bafoussam",
    name: "Agence de Bafoussam",
    address: "Face TALOTEL",
    phone: "695 38 10 08 - 233 44 37 63",
  },
  {
    region: "Sud",
    city: "Ebolowa",
    name: "Agence d’Ebolowa",
    address: "Province",
    phone: "222 28 49 81",
  },
  {
    region: "Sud",
    city: "Kribi",
    name: "Agence de Kribi",
    address: "À côté de la Préfecture",
    phone: "233 46 17 65",
  },
  {
    region: "Sud",
    city: "Sangmélima",
    name: "Agence de Sangmélima",
    address: "Derrière la Mairie et face au Commissariat central",
    phone: "222 248 894",
  },
  {
    region: "Sud-Ouest",
    city: "Limbé",
    name: "Agence de Limbé",
    address: "GRA - BOTA",
    phone: "233 33 29 59",
  },
] as const;

export type FneAgency = (typeof fneAgencyDirectory)[number];

export function findFneAgency(
  name: string | null | undefined,
  region: string,
  city: string,
): FneAgency | null {
  return (
    fneAgencyDirectory.find(
      (agency) =>
        agency.name === name &&
        agency.region === region &&
        agency.city === city,
    ) ?? null
  );
}

export const fneAdvisorSpecialties = ["orientation", "cadres", "competences", "entrepreneuriat", "agropastoral", "microentreprise"] as const;

export const fneAdvisorTypes = [
  "Conseiller emploi (orientation et placement)",
  "Conseiller Emploi du Bureau Cadres",
  "Expert évaluateur du Centre d’Évaluation des Compétences (CEC)",
  "Conseiller en accompagnement entrepreneurial",
  "Conseiller en accompagnement agro-pastoral",
  "Conseiller en accompagnement des micro-entreprises",
  "Autre fonction au FNE",
] as const;

export const fneOtherFunctions = [
  "Coordination d’agence",
  "Accueil et information",
  "Suivi administratif des dossiers",
  "Appui à la formation",
] as const;

export function specialtyForAdvisorType(type: string | undefined) {
  switch (type) {
    case "Conseiller emploi (orientation et placement)": return "orientation" as const;
    case "Conseiller Emploi du Bureau Cadres": return "cadres" as const;
    case "Expert évaluateur du Centre d’Évaluation des Compétences (CEC)": return "competences" as const;
    case "Conseiller en accompagnement entrepreneurial": return "entrepreneuriat" as const;
    case "Conseiller en accompagnement agro-pastoral": return "agropastoral" as const;
    case "Conseiller en accompagnement des micro-entreprises": return "microentreprise" as const;
    default: return undefined;
  }
}

export const beneficiaryTargetRoles = [
  "Assistant administratif",
  "Agriculteur ou technicien agricole",
  "Comptable",
  "Commercial",
  "Chauffeur ou livreur",
  "Cuisinier ou personnel hôtelier",
  "Développeur web",
  "Enseignant ou formateur",
  "Magasinier ou agent logistique",
  "Ouvrier qualifié du BTP",
  "Personnel de santé ou d’action sociale",
  "Technicien de maintenance",
  "Technicien informatique",
  "Vendeur ou conseiller clientèle",
  "Autre",
] as const;

export const beneficiaryGoals = [
  "Trouver un emploi",
  "Trouver un stage",
  "Suivre une formation",
  "Me reconvertir",
  "Autre",
] as const;

export const focusOptions = {
  entrepreneur: [
    "Structurer une idée de projet (CIIEJ)",
    "Créer ou formaliser une micro-entreprise",
    "Développer une activité existante (MICROPAR)",
    "Auto-emploi rural : agriculture, élevage, pêche ou sylviculture (PADER)",
    "Trouver une formation ou un accompagnement adapté",
  ],
  recruiter: [
    "Recrutement en CDI ou CDD",
    "Stages et alternance",
    "Présélection de candidats",
    "Suivi des recrutements",
  ],
  fne_agent: [
    "Accompagnement des chercheurs d’emploi",
    "Orientation vers les services et programmes FNE",
    "Suivi des parcours et dossiers",
    "Information sur les formations et compétences",
  ],
} as const satisfies Record<
  Exclude<ProfileType, "beneficiary">,
  readonly string[]
>;

export type ProfileType = (typeof profileTypes)[number];
export type BeneficiarySituation = (typeof situations)[number];
export type EntrepreneurStage = (typeof entrepreneurStages)[number];
export type PreferredLanguage = "fr" | "en";

const optionalText = (max: number) =>
  z.string().trim().max(max, `Maximum ${max} caractères.`).optional();

export const onboardingDraftSchema = z
  .object({
    step: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    profileType: z.enum(profileTypes).optional(),
    situation: z.enum(situations).optional(),
    entrepreneurStage: z.enum(entrepreneurStages).optional(),
    goal: z.enum(beneficiaryGoals).optional(),
    customGoal: optionalText(100),
    language: z.enum(["fr", "en"]).optional(),
    firstName: optionalText(80),
    lastName: optionalText(80),
    city: optionalText(100),
    diploma: optionalText(150),
    targetRole: z.enum(beneficiaryTargetRoles).optional(),
    customTargetRole: optionalText(120),
    organizationName: optionalText(160),
    position: optionalText(120),
    fneAdvisorType: z.enum(fneAdvisorTypes).optional(),
    fneAgencyRole: z.enum(["advisor", "head"]).optional(),
    fneRequestedSpecialty: z.enum(["orientation", "cadres", "competences"]).optional(),
    fneAdvisorSpecialties: z.array(z.enum(fneAdvisorSpecialties)).max(6).optional(),
    sector: optionalText(120),
    region: optionalText(100),
    projectName: optionalText(160),
    projectProblem: optionalText(1000),
    projectCustomers: optionalText(1000),
    projectDescription: optionalText(2000),
    entrepreneurCurrentStep: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
    entrepreneurDiagnosticSummary: optionalText(5000),
    entrepreneurDiagnosticValidated: z.boolean().optional(),
    entrepreneurReviewStatus: z.enum(["draft", "requested", "reviewed"]).optional(),
    entrepreneurOrientation: z.array(z.enum(["CIIEJ", "MICROPAR", "PADER", "Autre dispositif"])).max(4).optional(),
    entrepreneurActivityStatus: z.enum(["not_started", "active", "growing", "paused"]).optional(),
    entrepreneurPlanMilestones: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          title: z.string().trim().min(2).max(160),
          dueDate: optionalText(10),
          status: z.enum(["pending", "in_progress", "done"]),
        }).strict(),
      )
      .max(20)
      .optional(),
    entrepreneurFollowUpNotes: optionalText(5000),
    skills: z
      .array(z.string().trim().min(1).max(40))
      .max(12)
      .refine((skills) => new Set(skills.map((skill) => skill.toLowerCase())).size === skills.length)
      .optional(),
    focusAreas: z
      .array(z.string().trim().min(1).max(80))
      .max(8)
      .refine(
        (areas) =>
          new Set(areas.map((area) => area.toLocaleLowerCase())).size ===
          areas.length,
      )
      .optional(),
    consent: z.boolean().optional(),
  })
  .strict();

export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;

function requireText(
  value: string | undefined,
  field: keyof OnboardingDraft,
  label: string,
  ctx: z.RefinementCtx,
) {
  if (!value?.trim()) {
    ctx.addIssue({
      code: "custom",
      path: [field],
      message: `${label} est obligatoire.`,
    });
  }
}

function requireFneGeography(draft: OnboardingDraft, ctx: z.RefinementCtx) {
  requireText(draft.region, "region", "La région", ctx);

  if (draft.region && !fneRegions.some((region) => region === draft.region)) {
    ctx.addIssue({
      code: "custom",
      path: ["region"],
      message: "Choisis une région du Cameroun dans la liste.",
    });
  }
  if (
    draft.region &&
    draft.city &&
    !fneAgencyDirectory.some(
      (agency) => agency.region === draft.region && agency.city === draft.city,
    )
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["city"],
      message: "Choisis une ville qui possède une agence dans cette région.",
    });
  }
}

function requireProfileBasics(
  draft: OnboardingDraft,
  ctx: z.RefinementCtx,
) {
  if (!draft.profileType) {
    ctx.addIssue({
      code: "custom",
      path: ["profileType"],
      message: "Choisis le profil qui correspond à ton rôle.",
    });
    return;
  }

  requireText(draft.firstName, "firstName", "Le prénom", ctx);
  requireText(draft.lastName, "lastName", "Le nom", ctx);
  requireText(draft.city, "city", "La ville", ctx);

  if (draft.profileType === "beneficiary") {
    requireFneGeography(draft, ctx);
    requireText(draft.targetRole, "targetRole", "Le métier recherché", ctx);
    if (draft.targetRole === "Autre") {
      requireText(
        draft.customTargetRole,
        "customTargetRole",
        "Le métier recherché",
        ctx,
      );
    }
    return;
  }

  if (draft.profileType === "entrepreneur") {
    requireFneGeography(draft, ctx);
    requireText(
      draft.entrepreneurStage,
      "entrepreneurStage",
      "L’avancement de ton projet",
      ctx,
    );
    requireText(draft.sector, "sector", "Le secteur d’activité", ctx);
  } else if (draft.profileType === "recruiter") {
    requireText(draft.organizationName, "organizationName", "L’entreprise", ctx);
    requireText(draft.position, "position", "La fonction", ctx);
    requireText(draft.sector, "sector", "Le secteur d’activité", ctx);
  } else {
    requireText(draft.organizationName, "organizationName", "L’agence FNE", ctx);
    requireFneGeography(draft, ctx);
    if (draft.fneAgencyRole !== "head") requireText(draft.fneAdvisorType, "fneAdvisorType", "Le type de fonction au FNE", ctx);
    if (
      draft.region &&
      draft.city &&
      draft.organizationName &&
      !fneAgencyDirectory.some(
        (agency) =>
          agency.region === draft.region &&
          agency.city === draft.city &&
          agency.name === draft.organizationName,
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["organizationName"],
        message: "Choisis une agence correspondant à la ville et à la région.",
      });
    }
    if (draft.fneAdvisorType === "Autre fonction au FNE") {
      requireText(draft.position, "position", "La fonction au FNE", ctx);
    }
  }

  const allowedFocusAreas = focusOptions[draft.profileType];
  if (
    draft.focusAreas?.some(
      (area) => !allowedFocusAreas.some((allowedArea) => allowedArea === area),
    )
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["focusAreas"],
      message: "Un des sujets sélectionnés n’est pas valide pour ce profil.",
    });
  }
}

export const onboardingStepOneSchema = z.object({
  profileType: z.enum(profileTypes),
});

export const onboardingStepTwoSchema = onboardingDraftSchema.superRefine(
  requireProfileBasics,
);

export const onboardingCompletionSchema = onboardingDraftSchema.superRefine(
  (draft, ctx) => {
    requireProfileBasics(draft, ctx);

    if (draft.profileType === "beneficiary") {
      if (!draft.situation) {
        ctx.addIssue({
          code: "custom",
          path: ["situation"],
          message: "Indique ta situation actuelle.",
        });
      }

      requireText(draft.goal, "goal", "L’objectif professionnel", ctx);
      if (draft.goal === "Autre") {
        requireText(draft.customGoal, "customGoal", "Ton objectif", ctx);
      }

      if (!draft.language) {
        ctx.addIssue({
          code: "custom",
          path: ["language"],
          message: "Choisis la langue préférée pour ton accompagnement.",
        });
      }
    } else if (draft.profileType && draft.fneAgencyRole !== "head" && !draft.focusAreas?.length) {
      ctx.addIssue({
        code: "custom",
        path: ["focusAreas"],
        message: "Choisis au moins un sujet à suivre.",
      });
    }

    if (draft.consent !== true) {
      ctx.addIssue({
        code: "custom",
        path: ["consent"],
        message: "Confirme les informations et les modalités de partage.",
      });
    }
  },
);

export const onboardingUpdateRequestSchema = z
  .object({
    data: onboardingDraftSchema,
    complete: z.boolean(),
  })
  .strict();

export function isOnboardingComplete(draft: OnboardingDraft) {
  return onboardingCompletionSchema.safeParse(draft).success;
}

export function getOnboardingResumeStep(draft: OnboardingDraft) {
  if (!onboardingStepOneSchema.safeParse(draft).success) return 1;

  if (
    draft.step === 3 &&
    !onboardingStepTwoSchema.safeParse(draft).success
  ) {
    return 2;
  }

  return draft.step ?? 2;
}
