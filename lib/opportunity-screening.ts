import { z } from "zod";

export const screeningCriterionSchema = z.object({
  skill: z.string().trim().min(2).max(120),
  importance: z.enum(["essential", "desirable"]),
  question: z.string().trim().min(5).max(500),
});

export const opportunityScreeningSchema = z.object({
  enabled: z.boolean().default(true),
  mode: z.enum(["chat", "video"]).default("chat"),
  chatDurationMinutes: z.number().int().min(1).max(60).default(15),
  videoMaxAttempts: z.number().int().min(1).max(5).default(1),
  criteria: z.array(screeningCriterionSchema).max(8),
  conditions: z.string().trim().max(1000),
}).refine((value) => !value.enabled || value.criteria.length > 0, {
  message: "Ajoute au moins une compétence lorsque la présélection est activée.",
});

export type ScreeningCriterion = z.infer<typeof screeningCriterionSchema>;
export type OpportunityScreening = z.infer<typeof opportunityScreeningSchema>;

export function createScreeningQuestion(skill: string) {
  return `Peux-tu décrire une situation professionnelle où tu as utilisé la compétence « ${skill.trim()} » et expliquer comment tu as procédé ?`;
}
