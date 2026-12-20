ALTER TABLE "beneficiary_cv_chunk" ADD COLUMN "file_key" text NOT NULL;--> statement-breakpoint
ALTER TABLE "beneficiary_cv_chunk" DROP CONSTRAINT "beneficiary_cv_chunk_pk";--> statement-breakpoint
ALTER TABLE "beneficiary_cv_chunk" ADD CONSTRAINT "beneficiary_cv_chunk_pk" PRIMARY KEY("user_id","file_key","chunk_index");