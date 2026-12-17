BEGIN;

ALTER TABLE "categories"
ALTER COLUMN "normalized_name" SET NOT NULL;

ALTER TABLE "teams"
ALTER COLUMN "normalized_name" SET NOT NULL;

CREATE UNIQUE INDEX "categories_normalized_name_key"
ON "categories"("normalized_name");

CREATE UNIQUE INDEX "teams_normalized_name_key"
ON "teams"("normalized_name");

ALTER TABLE "seasons"
ALTER COLUMN "start_year" SET NOT NULL,
ALTER COLUMN "end_year" SET NOT NULL;

ALTER TABLE "seasons"
ADD CONSTRAINT "seasons_years_order_check"
CHECK ("start_year" <= "end_year");

COMMIT;
