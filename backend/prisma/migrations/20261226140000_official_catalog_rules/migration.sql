-- Enforce the agreed 12SPORT catalog model.
-- Existing records are preserved. Invalid legacy catalog data causes migration failure
-- rather than being silently rewritten or deleted.

CREATE TYPE "team_type" AS ENUM ('CLUB', 'NATIONAL');
CREATE TYPE "season_type" AS ENUM ('CLUB', 'NATIONAL');

ALTER TABLE "teams"
  ADD COLUMN "team_type" "team_type" NOT NULL DEFAULT 'CLUB';

ALTER TABLE "seasons"
  ADD COLUMN "season_type" "season_type" NOT NULL DEFAULT 'CLUB';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "categories"
    WHERE "normalized_name" NOT IN ('clb', 'dtqg')
  ) THEN
    RAISE EXCEPTION 'Catalog migration blocked: categories must be CLB or ĐTQG before applying official catalog rules.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "products" WHERE "season_id" IS NULL
  ) THEN
    RAISE EXCEPTION 'Catalog migration blocked: every existing product must be assigned a season before season_id becomes required.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "products" WHERE "shirt_type" NOT IN ('HOME', 'AWAY', 'THIRD')
  ) THEN
    RAISE EXCEPTION 'Catalog migration blocked: products contain unsupported shirt types. Convert them to HOME, AWAY, or THIRD first.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "product_variants" WHERE "size" NOT IN ('S', 'M', 'L', 'XL', 'XXL')
  ) THEN
    RAISE EXCEPTION 'Catalog migration blocked: product variants contain unsupported sizes. Convert them to S, M, L, XL, or XXL first.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "products"
    GROUP BY "team_id", "season_id", "shirt_type"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Catalog migration blocked: duplicate Team + Season + ShirtType products exist.';
  END IF;
END $$;

ALTER TABLE "products"
  ALTER COLUMN "season_id" SET NOT NULL;

CREATE UNIQUE INDEX "seasons_season_type_name_key"
  ON "seasons" ("season_type", "name");

CREATE UNIQUE INDEX "products_team_id_season_id_shirt_type_key"
  ON "products" ("team_id", "season_id", "shirt_type");

ALTER TABLE "categories"
  ADD CONSTRAINT "categories_official_names_check"
  CHECK ("normalized_name" IN ('clb', 'dtqg'));

ALTER TABLE "products"
  ADD CONSTRAINT "products_shirt_type_check"
  CHECK ("shirt_type" IN ('HOME', 'AWAY', 'THIRD'));

ALTER TABLE "product_variants"
  ADD CONSTRAINT "product_variants_size_check"
  CHECK ("size" IN ('S', 'M', 'L', 'XL', 'XXL'));

ALTER TABLE "seasons"
  ADD CONSTRAINT "seasons_official_format_check"
  CHECK (
    (
      "season_type" = 'CLUB'
      AND "end_year" = "start_year" + 1
      AND "name" = "start_year"::text || '/' || RIGHT("end_year"::text, 2)
    )
    OR
    (
      "season_type" = 'NATIONAL'
      AND "end_year" = "start_year"
      AND "name" = "start_year"::text
    )
  );
