-- Products a Customer saved for later.
CREATE TABLE "wishlists" (
    "id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wishlists_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "wishlists_product_id_idx" ON "wishlists"("product_id");

CREATE UNIQUE INDEX "wishlists_account_id_product_id_key" ON "wishlists"("account_id", "product_id");

ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
