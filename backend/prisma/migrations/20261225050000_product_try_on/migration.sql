-- Virtual try-on: transparent PNG of the shirt, three anchor points in percent, and an on/off flag.
ALTER TABLE "products"
ADD COLUMN "try_on_image_url" VARCHAR(2048),
ADD COLUMN "try_on_anchors" JSONB,
ADD COLUMN "try_on_enabled" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "products"
ADD CONSTRAINT "chk_products_try_on_complete"
CHECK (NOT "try_on_enabled" OR ("try_on_image_url" IS NOT NULL AND "try_on_anchors" IS NOT NULL));
