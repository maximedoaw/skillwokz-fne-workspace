CREATE TYPE "fne_agent_opportunity_type" AS ENUM('employment', 'training');--> statement-breakpoint
CREATE TABLE "fne_agent_opportunity" (
	"id" text PRIMARY KEY,
	"agent_user_id" text NOT NULL,
	"type" "fne_agent_opportunity_type" NOT NULL,
	"title" text NOT NULL,
	"organization_name" text NOT NULL,
	"description" text NOT NULL,
	"city" text NOT NULL,
	"region" text NOT NULL,
	"contract_type" text,
	"duration" text,
	"start_date" text,
	"application_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "fne_agent_opportunity_agent_created_index" ON "fne_agent_opportunity" ("agent_user_id","created_at");--> statement-breakpoint
CREATE INDEX "fne_agent_opportunity_type_created_index" ON "fne_agent_opportunity" ("type","created_at");--> statement-breakpoint
ALTER TABLE "fne_agent_opportunity" ADD CONSTRAINT "fne_agent_opportunity_agent_user_id_user_id_fkey" FOREIGN KEY ("agent_user_id") REFERENCES "user"("id") ON DELETE CASCADE;