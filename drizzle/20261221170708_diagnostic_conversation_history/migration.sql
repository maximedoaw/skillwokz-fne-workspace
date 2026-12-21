CREATE TYPE "diagnostic_conversation_type" AS ENUM('chat', 'video');--> statement-breakpoint
CREATE TABLE "beneficiary_diagnostic_conversation" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"provider_session_id" text NOT NULL,
	"type" "diagnostic_conversation_type" NOT NULL,
	"messages" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "beneficiary_diagnostic_conversation_user_created_index" ON "beneficiary_diagnostic_conversation" ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "beneficiary_diagnostic_conversation_provider_unique" ON "beneficiary_diagnostic_conversation" ("user_id","type","provider_session_id");--> statement-breakpoint
ALTER TABLE "beneficiary_diagnostic_conversation" ADD CONSTRAINT "beneficiary_diagnostic_conversation_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;