DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "opportunity_video_attempt" WHERE "video_base64" IS NOT NULL) THEN
    RAISE EXCEPTION 'Existing video recordings require review before removing video columns';
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE "opportunity_video_attempt" DROP COLUMN "video_base64";--> statement-breakpoint
ALTER TABLE "opportunity_video_attempt" DROP COLUMN "mime_type";
