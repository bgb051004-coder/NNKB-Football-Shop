-- CreateEnum
CREATE TYPE "try_on_kit_type" AS ENUM ('HOME', 'AWAY', 'THIRD', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "try_on_view_type" AS ENUM ('FRONT', 'BACK', 'SIDE', 'UNKNOWN');

-- CreateTable
CREATE TABLE "try_on_assets" (
    "id" UUID NOT NULL,
    "asset_code" VARCHAR(100) NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "storage_path" VARCHAR(2048) NOT NULL,
    "club_code" VARCHAR(20) NOT NULL,
    "kit_type" "try_on_kit_type" NOT NULL,
    "view_type" "try_on_view_type" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "try_on_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_try_on_asset_links" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_try_on_asset_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "try_on_assets_asset_code_key" ON "try_on_assets"("asset_code");

-- CreateIndex
CREATE INDEX "try_on_assets_club_code_kit_type_idx" ON "try_on_assets"("club_code", "kit_type");

-- CreateIndex
CREATE INDEX "try_on_assets_view_type_idx" ON "try_on_assets"("view_type");

-- CreateIndex
CREATE INDEX "try_on_assets_is_active_idx" ON "try_on_assets"("is_active");

-- CreateIndex
CREATE INDEX "product_try_on_asset_links_product_id_is_default_idx" ON "product_try_on_asset_links"("product_id", "is_default");

-- CreateIndex
CREATE INDEX "product_try_on_asset_links_asset_id_idx" ON "product_try_on_asset_links"("asset_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_try_on_asset_links_product_id_asset_id_key" ON "product_try_on_asset_links"("product_id", "asset_id");

-- AddForeignKey
ALTER TABLE "product_try_on_asset_links" ADD CONSTRAINT "product_try_on_asset_links_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "product_try_on_asset_links" ADD CONSTRAINT "product_try_on_asset_links_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "try_on_assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
