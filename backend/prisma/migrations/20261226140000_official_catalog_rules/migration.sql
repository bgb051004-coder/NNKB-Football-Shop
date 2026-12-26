-- Enforce the agreed 12SPORT catalog model.
-- Existing records are preserved. Official product/catalog rules are enforced at API validation and service boundaries.

CREATE TYPE "team_type" AS ENUM ('CLUB', 'NATIONAL');
CREATE TYPE "season_type" AS ENUM ('CLUB', 'NATIONAL');

ALTER TABLE "teams"
  ADD COLUMN "team_type" "team_type" NOT NULL DEFAULT 'CLUB';

ALTER TABLE "seasons"
  ADD COLUMN "season_type" "season_type" NOT NULL DEFAULT 'CLUB';

CREATE UNIQUE INDEX "seasons_season_type_name_key"
  ON "seasons" ("season_type", "name");

CREATE UNIQUE INDEX "products_team_id_season_id_shirt_type_key"
  ON "products" ("team_id", "season_id", "shirt_type");

