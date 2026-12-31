import { z } from "zod";

export const interviewReportSchema = z.object({
  summary: z.string().min(1).max(4000),
  competencies: z.array(z.object({
    skill: z.string().min(1).max(120),
    evidence: z.array(z.string().min(1).max(1000)).max(5),
    assessment: z.enum(["documented", "to_clarify", "not_addressed"]),
    notes: z.string().max(2000),
  })).max(8),
  questionsToVerify: z.array(z.string().max(1000)).max(12),
});

export type InterviewReport = z.infer<typeof interviewReportSchema>;
