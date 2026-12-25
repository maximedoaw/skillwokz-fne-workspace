CREATE TABLE "fne_agent_opportunity_application" (
	"id" text PRIMARY KEY,
	"opportunity_id" text NOT NULL,
	"candidate_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "fne_agent_opportunity_application_unique" ON "fne_agent_opportunity_application" ("opportunity_id","candidate_user_id");--> statement-breakpoint
CREATE INDEX "fne_agent_opportunity_application_opportunity_created_index" ON "fne_agent_opportunity_application" ("opportunity_id","created_at");--> statement-breakpoint
CREATE INDEX "fne_agent_opportunity_application_candidate_created_index" ON "fne_agent_opportunity_application" ("candidate_user_id","created_at");--> statement-breakpoint
ALTER TABLE "fne_agent_opportunity_application" ADD CONSTRAINT "fne_agent_opportunity_application_GirxlezeKAlU_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "fne_agent_opportunity"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "fne_agent_opportunity_application" ADD CONSTRAINT "fne_agent_opportunity_application_XDIIWGLOsZJO_fkey" FOREIGN KEY ("candidate_user_id") REFERENCES "user"("id") ON DELETE CASCADE;