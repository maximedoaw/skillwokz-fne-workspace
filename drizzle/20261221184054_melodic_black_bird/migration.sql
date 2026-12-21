CREATE TYPE "beneficiary_agent_assignment_status" AS ENUM('queued', 'assigned', 'completed');--> statement-breakpoint
CREATE TABLE "beneficiary_agent_assignment" (
	"id" text PRIMARY KEY,
	"candidate_user_id" text NOT NULL UNIQUE,
	"agent_user_id" text,
	"region" text NOT NULL,
	"city" text NOT NULL,
	"status" "beneficiary_agent_assignment_status" DEFAULT 'queued'::"beneficiary_agent_assignment_status" NOT NULL,
	"queued_at" timestamp DEFAULT now() NOT NULL,
	"assigned_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "beneficiary_agent_assignment_zone_queue_index" ON "beneficiary_agent_assignment" ("region","city","status","queued_at");--> statement-breakpoint
CREATE INDEX "beneficiary_agent_assignment_agent_status_index" ON "beneficiary_agent_assignment" ("agent_user_id","status");--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD CONSTRAINT "beneficiary_agent_assignment_candidate_user_id_user_id_fkey" FOREIGN KEY ("candidate_user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment" ADD CONSTRAINT "beneficiary_agent_assignment_agent_user_id_user_id_fkey" FOREIGN KEY ("agent_user_id") REFERENCES "user"("id") ON DELETE SET NULL;