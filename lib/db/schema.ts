import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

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

export const authSchema = { user, session, account, verification };
