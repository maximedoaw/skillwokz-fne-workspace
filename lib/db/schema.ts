import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { OpportunityScreening } from "@/lib/opportunity-screening";
import type { InterviewReport } from "@/lib/opportunity-interview-report";

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("emailVerified").notNull().default(false),
    image: text("image"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("user_email_unique").on(table.email)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expiresAt").notNull(),
    token: text("token").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    ipAddress: text("ipAddress"),
    userAgent: text("userAgent"),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("session_token_unique").on(table.token),
    index("session_userId_index").on(table.userId),
  ],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("accountId").notNull(),
    providerId: text("providerId").notNull(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
    refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [index("account_userId_index").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expiresAt").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [index("verification_identifier_index").on(table.identifier)],
);

export const onboardingProfile = pgTable("onboarding_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  data: jsonb("data").$type<import("@/lib/onboarding").OnboardingDraft>().notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const beneficiaryCv = pgTable("beneficiary_cv", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  fileKey: text("file_key").notNull().unique(),
  fileUrl: text("file_url"),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  resumeText: text("resume_text"),
  resumeStructured: jsonb("resume_structured").$type<BeneficiaryCvStructuredData>(),
  extractionStatus: text("extraction_status").notNull().default("PENDING"),
  ragIndexStatus: text("rag_index_status").notNull().default("PENDING"),
  indexedAt: timestamp("indexed_at"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export interface BeneficiaryCvStructuredData {
  headline: string;
  summary: string;
  skills: string[];
  experiences: Array<{
    position: string;
    company: string;
    startDate?: string;
    endDate?: string;
    current: boolean;
    description?: string;
  }>;
  education: Array<{
    degree: string;
    institution: string;
    field?: string;
    startDate?: string;
    endDate?: string;
    current: boolean;
  }>;
}

export const beneficiaryCvChunk = pgTable(
  "beneficiary_cv_chunk",
  {
    userId: text("user_id")
      .notNull()
      .references(() => beneficiaryCv.userId, { onDelete: "cascade" }),
    fileKey: text("file_key").notNull(),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    embedding: jsonb("embedding").$type<number[]>().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.fileKey, table.chunkIndex],
      name: "beneficiary_cv_chunk_pk",
    }),
  ],
);

export const beneficiaryIdentityDocument = pgTable(
  "beneficiary_identity_document",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    fileKey: text("file_key").notNull().unique(),
    fileUrl: text("file_url"),
    fileName: text("file_name").notNull(),
    fileSize: integer("file_size").notNull(),
    uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  },
);

export const diagnosticConversationType = pgEnum(
  "diagnostic_conversation_type",
  ["chat", "video"],
);

export const beneficiaryDiagnosticConversation = pgTable(
  "beneficiary_diagnostic_conversation",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    providerSessionId: text("provider_session_id").notNull(),
    type: diagnosticConversationType("type").notNull(),
    messages: jsonb("messages")
      .$type<
        Array<{
          id: string;
          role: "user" | "assistant";
          content: string;
          createdAt: string;
          source: "text" | "voice";
        }>
      >()
      .notNull()
      .default([]),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("beneficiary_diagnostic_conversation_user_created_index").on(
      table.userId,
      table.createdAt,
    ),
    uniqueIndex("beneficiary_diagnostic_conversation_provider_unique").on(
      table.userId,
      table.type,
      table.providerSessionId,
    ),
  ],
);

export const beneficiaryAgentAssignmentStatus = pgEnum(
  "beneficiary_agent_assignment_status",
  ["queued", "assigned", "completed"],
);

export const beneficiaryAgentReviewDecision = pgEnum(
  "beneficiary_agent_review_decision",
  ["approved", "needs_documents"],
);

export type BeneficiaryAgentReviewEventAction =
  | "approved"
  | "needs_documents"
  | "message";

export const beneficiaryAgentAssignment = pgTable(
  "beneficiary_agent_assignment",
  {
    id: text("id").primaryKey(),
    candidateUserId: text("candidate_user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    agentUserId: text("agent_user_id").references(() => user.id),
    region: text("region").notNull(),
    city: text("city").notNull(),
    diagnosticSummary: text("diagnostic_summary"),
    reviewDecision: beneficiaryAgentReviewDecision("review_decision"),
    reviewNote: text("review_note"),
    missingDocuments: jsonb("missing_documents")
      .$type<string[]>()
      .notNull()
      .default([]),
    matricule: text("matricule"),
    decidedAt: timestamp("decided_at"),
    status: beneficiaryAgentAssignmentStatus("status")
      .notNull()
      .default("queued"),
    queuedAt: timestamp("queued_at").notNull().defaultNow(),
    assignedAt: timestamp("assigned_at"),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("beneficiary_agent_assignment_zone_queue_index").on(
      table.region,
      table.city,
      table.status,
      table.queuedAt,
    ),
    index("beneficiary_agent_assignment_agent_status_index").on(
      table.agentUserId,
      table.status,
    ),
    uniqueIndex("beneficiary_agent_assignment_matricule_unique").on(
      table.matricule,
    ),
  ],
);

export const beneficiaryAgentTransferRequest = pgTable("beneficiary_agent_transfer_request", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id").notNull().references(() => beneficiaryAgentAssignment.id, { onDelete: "cascade" }),
  requesterId: text("requester_id").notNull().references(() => user.id),
  targetId: text("target_id").notNull().references(() => user.id),
  agencyName: text("agency_name").notNull(),
  justification: text("justification").notNull(),
  attachmentName: text("attachment_name"),
  attachmentBase64: text("attachment_base64"),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  reviewerId: text("reviewer_id").references(() => user.id),
  reviewNote: text("review_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
}, (table) => [
  index("beneficiary_transfer_agency_status_index").on(table.agencyName, table.status, table.createdAt),
  uniqueIndex("beneficiary_transfer_pending_unique").on(table.assignmentId).where(sql`status = 'pending'`),
]);

export const beneficiaryAgentAssignmentReviewEvent = pgTable(
  "beneficiary_agent_assignment_review_event",
  {
    id: text("id").primaryKey(),
    assignmentId: text("assignment_id")
      .notNull()
      .references(() => beneficiaryAgentAssignment.id, { onDelete: "cascade" }),
    agentUserId: text("agent_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    action: text("action")
      .$type<BeneficiaryAgentReviewEventAction>()
      .notNull(),
    missingDocuments: jsonb("missing_documents")
      .$type<string[]>()
      .notNull()
      .default([]),
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("beneficiary_agent_assignment_review_event_history_index").on(
      table.assignmentId,
      table.createdAt,
      table.id,
    ),
  ],
);

export const fneAgentOpportunityType = pgEnum(
  "fne_agent_opportunity_type",
  ["employment", "training"],
);

export const fneAgentOpportunity = pgTable(
  "fne_agent_opportunity",
  {
    id: text("id").primaryKey(),
    agentUserId: text("agent_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: fneAgentOpportunityType("type").notNull(),
    title: text("title").notNull(),
    organizationName: text("organization_name").notNull(),
    description: text("description").notNull(),
    city: text("city").notNull(),
    region: text("region").notNull(),
    contractType: text("contract_type"),
    duration: text("duration"),
    startDate: text("start_date"),
    applicationUrl: text("application_url"),
    screening: jsonb("screening").$type<OpportunityScreening>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("fne_agent_opportunity_agent_created_index").on(
      table.agentUserId,
      table.createdAt,
    ),
    index("fne_agent_opportunity_type_created_index").on(
      table.type,
      table.createdAt,
    ),
  ],
);

export const fneAgentOpportunityApplication = pgTable(
  "fne_agent_opportunity_application",
  {
    id: text("id").primaryKey(),
    opportunityId: text("opportunity_id")
      .notNull()
      .references(() => fneAgentOpportunity.id, { onDelete: "cascade" }),
    candidateUserId: text("candidate_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    screeningInterview: jsonb("screening_interview").$type<{
      sessionId: string;
      startedAt?: string;
      report?: InterviewReport;
      messages: { role: "user" | "assistant"; content: string }[];
      status: "in_progress" | "completed";
    }>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("fne_agent_opportunity_application_unique").on(
      table.opportunityId,
      table.candidateUserId,
    ),
    index("fne_agent_opportunity_application_opportunity_created_index").on(
      table.opportunityId,
      table.createdAt,
    ),
    index("fne_agent_opportunity_application_candidate_created_index").on(
      table.candidateUserId,
      table.createdAt,
    ),
  ],
);

export const opportunityVideoAttempt = pgTable("opportunity_video_attempt", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => fneAgentOpportunityApplication.id, { onDelete: "cascade" }),
  attemptNumber: integer("attempt_number").notNull(),
  status: text("status").$type<"started" | "saved">().notNull().default("started"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [uniqueIndex("opportunity_video_attempt_number_unique").on(table.applicationId, table.attemptNumber)]);

export const authSchema = {
  user,
  session,
  account,
  verification,
};
