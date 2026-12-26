-- Enforce the agreed 12SPORT catalog model.
-- Existing records are preserved. Official catalog rules are enforced at API validation and service boundaries.

CREATE TYPE "team_type" AS ENUM ('CLUB', 'NATIONAL');
CREATE TYPE "season_type" AS ENUM ('CLUB', 'NATIONAL');

ALTER TABLE "teams"
  ADD COLUMN "team_type" "team_type" NOT NULL DEFAULT 'CLUB';

ALTER TABLE "seasons"
  ADD COLUMN "season_type" "season_type" NOT NULL DEFAULT 'CLUB';

DO $catalog$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "products"
    WHERE "season_id" IS NOT NULL
    GROUP BY "team_id", "season_id", "shirt_type"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Catalog migration blocked: duplicate Team + Season + ShirtType products exist.';
  END IF;
END
$catalog$;

CREATE UNIQUE INDEX "seasons_season_type_name_key"
  ON "seasons" ("season_type", "name");

CREATE UNIQUE INDEX "products_team_id_season_id_shirt_type_key"
  ON "products" ("team_id", "season_id", "shirt_type");

-- Replace the legacy shirt-type whitelist and constrain the official size catalog.
ALTER TABLE "products"
  DROP CONSTRAINT IF EXISTS "chk_products_shirt_type";

ALTER TABLE "products"
  ADD CONSTRAINT "chk_products_shirt_type"
  CHECK ("shirt_type" IN ('HOME', 'AWAY', 'THIRD')) NOT VALID;

ALTER TABLE "product_variants"
  ADD CONSTRAINT "chk_product_variants_size"
  CHECK ("size" IN ('S', 'M', 'L', 'XL', 'XXL')) NOT VALID;
