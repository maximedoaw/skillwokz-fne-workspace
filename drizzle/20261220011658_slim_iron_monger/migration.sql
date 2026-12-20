CREATE TABLE "beneficiary_cv_chunk" (
	"user_id" text,
	"chunk_index" integer,
	"content" text NOT NULL,
	"embedding" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "beneficiary_cv_chunk_pk" PRIMARY KEY("user_id","chunk_index")
);
--> statement-breakpoint
ALTER TABLE "beneficiary_cv" ADD COLUMN "resume_text" text;--> statement-breakpoint
ALTER TABLE "beneficiary_cv" ADD COLUMN "resume_structured" jsonb;--> statement-breakpoint
ALTER TABLE "beneficiary_cv" ADD COLUMN "extraction_status" text DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "beneficiary_cv" ADD COLUMN "rag_index_status" text DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "beneficiary_cv" ADD COLUMN "indexed_at" timestamp;--> statement-breakpoint
ALTER TABLE "beneficiary_cv_chunk" ADD CONSTRAINT "beneficiary_cv_chunk_user_id_beneficiary_cv_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "beneficiary_cv"("user_id") ON DELETE CASCADE;