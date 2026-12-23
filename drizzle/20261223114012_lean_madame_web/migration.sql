CREATE TYPE "beneficiary_agent_review_decision" AS ENUM('approved', 'needs_documents');--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD COLUMN "review_decision" "beneficiary_agent_review_decision";--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD COLUMN "missing_documents" jsonb DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD COLUMN "matricule" text;--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD COLUMN "decided_at" timestamp;--> statement-breakpoint
CREATE UNIQUE INDEX "beneficiary_agent_assignment_matricule_unique" ON "beneficiary_agent_assignment" ("matricule");