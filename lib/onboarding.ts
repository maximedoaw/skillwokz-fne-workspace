export const profileTypes = [
  "beneficiary",
  "fne_advisor",
  "recruiter",
  "training_center",
  "agency_manager",
  "central_admin",
] as const;

export const situations = [
  "young_graduate",
  "job_seeker",
  "career_change",
] as const;

export type ProfileType = (typeof profileTypes)[number];
export type BeneficiarySituation = (typeof situations)[number];
export type PreferredLanguage = "fr" | "en";

export type OnboardingDraft = {
  step?: 1 | 2 | 3;
  profileType?: ProfileType;
  situation?: BeneficiarySituation;
  goal?: string;
  customGoal?: string;
  language?: PreferredLanguage;
  firstName?: string;
  lastName?: string;
  city?: string;
  diploma?: string;
  targetRole?: string;
  organizationName?: string;
  position?: string;
  sector?: string;
  region?: string;
  skills?: string[];
  focusAreas?: string[];
  consent?: boolean;
};

const textLimits: Partial<Record<keyof OnboardingDraft, number>> = {
  goal: 100,
  customGoal: 100,
  firstName: 80,
  lastName: 80,
  city: 100,
  diploma: 150,
  targetRole: 120,
  organizationName: 160,
  position: 120,
  sector: 120,
  region: 100,
};

export function validateOnboardingDraft(
  value: unknown,
): value is OnboardingDraft {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const draft = value as Record<string, unknown>;
  const allowedFields = new Set([
    "step",
    "profileType",
    "situation",
    "goal",
    "customGoal",
    "language",
    "firstName",
    "lastName",
    "city",
    "diploma",
    "targetRole",
    "organizationName",
    "position",
    "sector",
    "region",
    "skills",
    "focusAreas",
    "consent",
  ]);

  if (Object.keys(draft).some((key) => !allowedFields.has(key))) return false;

  if (
    "step" in draft &&
    draft.step !== 1 &&
    draft.step !== 2 &&
    draft.step !== 3
  ) {
    return false;
  }

  if (
    "profileType" in draft &&
    !profileTypes.includes(draft.profileType as ProfileType)
  ) {
    return false;
  }

  if (
    "situation" in draft &&
    !situations.includes(draft.situation as BeneficiarySituation)
  ) {
    return false;
  }

  if (
    "language" in draft &&
    draft.language !== "fr" &&
    draft.language !== "en"
  ) {
    return false;
  }

  if ("consent" in draft && typeof draft.consent !== "boolean") {
    return false;
  }

  for (const [field, maxLength] of Object.entries(textLimits)) {
    const text = draft[field];
    if (
      text !== undefined &&
      (typeof text !== "string" || text.trim().length > maxLength)
    ) {
      return false;
    }
  }

  if (
    !validateStringList(draft, "skills", 12, 40) ||
    !validateStringList(draft, "focusAreas", 8, 80)
  ) {
    return false;
  }

  return true;
}

function validateStringList(
  draft: Record<string, unknown>,
  field: string,
  maxItems: number,
  maxLength: number,
) {
  if (!(field in draft)) return true;

  const values = draft[field];
  return (
    Array.isArray(values) &&
    values.length <= maxItems &&
    values.every(
      (value) =>
        typeof value === "string" &&
        value.trim().length > 0 &&
        value.trim().length <= maxLength,
    )
  );
}

export function isOnboardingComplete(draft: OnboardingDraft) {
  const hasContact =
    Boolean(draft.firstName?.trim()) &&
    Boolean(draft.lastName?.trim()) &&
    Boolean(draft.city?.trim()) &&
    draft.consent === true;

  if (!hasContact || !draft.profileType) return false;

  if (draft.profileType === "beneficiary") {
    return Boolean(
      draft.situation &&
        draft.goal &&
        (draft.goal !== "Autre" || draft.customGoal?.trim()) &&
        draft.language,
    );
  }

  const hasOrganization =
    Boolean(draft.organizationName?.trim()) &&
    Boolean(draft.position?.trim()) &&
    Boolean(draft.focusAreas?.length);

  if (draft.profileType === "recruiter" || draft.profileType === "training_center") {
    return hasOrganization && Boolean(draft.sector?.trim());
  }

  if (draft.profileType === "agency_manager") {
    return hasOrganization && Boolean(draft.region?.trim());
  }

  return hasOrganization;
}
