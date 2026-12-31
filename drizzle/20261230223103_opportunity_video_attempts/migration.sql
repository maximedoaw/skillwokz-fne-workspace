CREATE TABLE "opportunity_video_attempt" (
	"id" text PRIMARY KEY,
	"application_id" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"status" text DEFAULT 'started' NOT NULL,
	"video_base64" text,
	"mime_type" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "opportunity_video_attempt_number_unique" ON "opportunity_video_attempt" ("application_id","attempt_number");--> statement-breakpoint
ALTER TABLE "opportunity_video_attempt" ADD CONSTRAINT "opportunity_video_attempt_7qJj9B69YlB1_fkey" FOREIGN KEY ("application_id") REFERENCES "fne_agent_opportunity_application"("id") ON DELETE CASCADE;