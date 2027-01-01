CREATE TABLE "beneficiary_agent_transfer_request" (
	"id" text PRIMARY KEY,
	"assignment_id" text NOT NULL,
	"requester_id" text NOT NULL,
	"target_id" text NOT NULL,
	"agency_name" text NOT NULL,
	"justification" text NOT NULL,
	"attachment_name" text,
	"attachment_base64" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewer_id" text,
	"review_note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"reviewed_at" timestamp
);
--> statement-breakpoint
CREATE INDEX "beneficiary_transfer_agency_status_index" ON "beneficiary_agent_transfer_request" ("agency_name","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "beneficiary_transfer_pending_unique" ON "beneficiary_agent_transfer_request" ("assignment_id") WHERE status = 'pending';--> statement-breakpoint
ALTER TABLE "beneficiary_agent_transfer_request" ADD CONSTRAINT "beneficiary_agent_transfer_request_HGaKz4clmEkz_fkey" FOREIGN KEY ("assignment_id") REFERENCES "beneficiary_agent_assignment"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "beneficiary_agent_transfer_request" ADD CONSTRAINT "beneficiary_agent_transfer_request_requester_id_user_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "beneficiary_agent_transfer_request" ADD CONSTRAINT "beneficiary_agent_transfer_request_target_id_user_id_fkey" FOREIGN KEY ("target_id") REFERENCES "user"("id");--> statement-breakpoint
ALTER TABLE "beneficiary_agent_transfer_request" ADD CONSTRAINT "beneficiary_agent_transfer_request_reviewer_id_user_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "user"("id");