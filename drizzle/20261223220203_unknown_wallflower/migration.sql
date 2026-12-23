CREATE TABLE "beneficiary_agent_assignment_review_event" (
	"id" text PRIMARY KEY,
	"assignment_id" text NOT NULL,
	"agent_user_id" text,
	"action" text NOT NULL,
	"missing_documents" jsonb DEFAULT '[]' NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "beneficiary_agent_assignment_review_event_history_index" ON "beneficiary_agent_assignment_review_event" ("assignment_id","created_at","id");--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment_review_event" ADD CONSTRAINT "beneficiary_agent_assignment_review_event_JCRvyYl5J69L_fkey" FOREIGN KEY ("assignment_id") REFERENCES "beneficiary_agent_assignment"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "beneficiary_agent_assignment_review_event" ADD CONSTRAINT "beneficiary_agent_assignment_review_event_eyYDMUuOIWv3_fkey" FOREIGN KEY ("agent_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
INSERT INTO "beneficiary_agent_assignment_review_event" (
	"id",
	"assignment_id",
	"agent_user_id",
	"action",
	"missing_documents",
	"note",
	"created_at"
)
SELECT
	'legacy-' || assignment."id",
	assignment."id",
	assignment."agent_user_id",
	coalesce(assignment."review_decision"::text, 'message'),
	coalesce(assignment."missing_documents", '[]'::jsonb),
	assignment."review_note",
	coalesce(assignment."decided_at", assignment."updated_at", now())
FROM "beneficiary_agent_assignment" AS assignment
WHERE assignment."review_decision" IS NOT NULL
	OR assignment."review_note" IS NOT NULL;