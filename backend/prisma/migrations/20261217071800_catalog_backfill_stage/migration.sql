BEGIN;

ALTER TABLE "categories"
ADD COLUMN "normalized_name" TEXT;

ALTER TABLE "teams"
ADD COLUMN "normalized_name" TEXT;

ALTER TABLE "seasons"
ADD COLUMN "start_year" INTEGER,
ADD COLUMN "end_year" INTEGER;

COMMIT;
