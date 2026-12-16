-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create sequences for auto-generated codes
CREATE SEQUENCE product_code_seq
START WITH 1
INCREMENT BY 1;

CREATE SEQUENCE order_code_seq
START WITH 1
INCREMENT BY 1;
-- CreateEnum
CREATE TYPE "account_role" AS ENUM ('ADMIN', 'CUSTOMER');

-- CreateEnum
CREATE TYPE "account_status" AS ENUM ('ACTIVE', 'LOCKED');

-- CreateEnum
CREATE TYPE "catalog_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "product_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "variant_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "embedding_status" AS ENUM ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "inventory_adjustment_source" AS ENUM ('MANUAL', 'ORDER_CREATED', 'ORDER_CANCELLED', 'ORDER_REJECTED', 'DELIVERY_FAILURE_CANCELLED');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'SHIPPING', 'DELIVERED');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('COD');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('UNPAID', 'PAID');

-- CreateEnum
CREATE TYPE "discount_type" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT');

-- CreateEnum
CREATE TYPE "coupon_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "audit_result" AS ENUM ('SUCCESS', 'FAILURE', 'DENIED');

-- CreateEnum
CREATE TYPE "embedding_source" AS ENUM ('IMAGE_CREATED', 'IMAGE_REPLACED', 'ADMIN_RETRY');

-- CreateEnum
CREATE TYPE "embedding_history_status" AS ENUM ('PROCESSING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "statistic_metric_type" AS ENUM ('DAILY_REVENUE', 'DAILY_ORDER_COUNT', 'DAILY_PRODUCT_SALES');

-- CreateEnum
CREATE TYPE "statistic_dimension_type" AS ENUM ('ALL', 'PRODUCT');

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(15),
    "role" "account_role" NOT NULL,
    "status" "account_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "addresses" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "recipient_name" VARCHAR(100) NOT NULL,
    "recipient_phone" VARCHAR(15) NOT NULL,
    "province" VARCHAR(100) NOT NULL,
    "ward" VARCHAR(100) NOT NULL,
    "detail_address" VARCHAR(255) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "status" "catalog_status" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "status" "catalog_status" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seasons" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "status" "catalog_status" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "seasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "product_code" VARCHAR(20) NOT NULL DEFAULT ('SP-'::text || lpad(nextval('product_code_seq'::regclass)::text, 6, '0'::text)),
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "category_id" UUID NOT NULL,
    "team_id" UUID NOT NULL,
    "season_id" UUID,
    "shirt_type" VARCHAR(30) NOT NULL,
    "price" INTEGER NOT NULL,
    "status" "product_status" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "size" VARCHAR(10) NOT NULL,
    "stock_quantity" INTEGER NOT NULL DEFAULT 0,
    "status" "variant_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_images" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "image_url" VARCHAR(2048) NOT NULL,
    "pending_image_url" VARCHAR(2048),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "embedding_status" "embedding_status" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_adjustments" (
    "id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "admin_id" UUID,
    "order_id" UUID,
    "source_type" "inventory_adjustment_source" NOT NULL,
    "quantity_before" INTEGER NOT NULL,
    "quantity_after" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "description" TEXT,
    "discount_type" "discount_type" NOT NULL,
    "discount_value" BIGINT NOT NULL,
    "min_order_amount" BIGINT NOT NULL DEFAULT 0,
    "max_discount_amount" BIGINT,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "usage_limit" INTEGER,
    "used_count" INTEGER NOT NULL DEFAULT 0,
    "status" "coupon_status" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "order_code" VARCHAR(30) NOT NULL DEFAULT ('DH-'::text || lpad(nextval('order_code_seq'::regclass)::text, 6, '0'::text)),
    "customer_id" UUID NOT NULL,
    "source_address_id" UUID,
    "status" "order_status" NOT NULL,
    "payment_method" "payment_method" NOT NULL,
    "payment_status" "payment_status" NOT NULL,
    "subtotal" BIGINT NOT NULL,
    "discount_amount" BIGINT NOT NULL,
    "shipping_fee" BIGINT NOT NULL,
    "total_amount" BIGINT NOT NULL,
    "coupon_id" UUID,
    "coupon_code_snapshot" VARCHAR(50),
    "recipient_name_snapshot" VARCHAR(100) NOT NULL,
    "recipient_phone_snapshot" VARCHAR(15) NOT NULL,
    "province_snapshot" VARCHAR(100) NOT NULL,
    "ward_snapshot" VARCHAR(100) NOT NULL,
    "detail_address_snapshot" VARCHAR(255) NOT NULL,
    "idempotency_key" VARCHAR(100) NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "product_code_snapshot" VARCHAR(20) NOT NULL,
    "product_name_snapshot" VARCHAR(200) NOT NULL,
    "shirt_type_snapshot" VARCHAR(30) NOT NULL,
    "size_snapshot" VARCHAR(10) NOT NULL,
    "unit_price" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "line_total" BIGINT NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_status_histories" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "old_status" "order_status",
    "new_status" "order_status" NOT NULL,
    "changed_by_account_id" UUID,
    "changed_by_name_snapshot" VARCHAR(100) NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_failures" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "attempted_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "delivery_failures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cod_payments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "confirmed_by_admin_id" UUID NOT NULL,
    "paid_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cod_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "recipient_account_id" UUID NOT NULL,
    "recipient_role" "account_role" NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "content" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "related_entity_type" VARCHAR(50),
    "related_entity_id" UUID,
    "event_key" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMPTZ(3),

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_account_id" UUID,
    "actor_name_snapshot" VARCHAR(100) NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" UUID,
    "entity_label_snapshot" VARCHAR(200),
    "result" "audit_result" NOT NULL,
    "old_data" JSONB,
    "new_data" JSONB,
    "metadata" JSONB,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_image_embeddings" (
    "id" UUID NOT NULL,
    "product_image_id" UUID NOT NULL,
    "embedding" vector(512),
    "model_name" VARCHAR(100),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_image_embeddings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "embedding_histories" (
    "id" UUID NOT NULL,
    "product_image_id" UUID NOT NULL,
    "triggered_by_admin_id" UUID,
    "source" "embedding_source" NOT NULL,
    "status" "embedding_history_status" NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "completed_at" TIMESTAMPTZ(3),
    "error_message" TEXT,

    CONSTRAINT "embedding_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_configurations" (
    "id" UUID NOT NULL,
    "config_key" VARCHAR(100) NOT NULL,
    "config_value" JSONB NOT NULL,
    "description" TEXT,
    "updated_by_admin_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "system_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_statistics" (
    "id" UUID NOT NULL,
    "statistic_date" DATE NOT NULL,
    "metric_type" "statistic_metric_type" NOT NULL,
    "dimension_type" "statistic_dimension_type" NOT NULL,
    "dimension_key" VARCHAR(100) NOT NULL,
    "dimension_label_snapshot" VARCHAR(200) NOT NULL,
    "metric_value" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_statistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carts" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_items" (
    "id" UUID NOT NULL,
    "cart_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_sync_requests" (
    "id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "idempotency_key" VARCHAR(100) NOT NULL,
    "request_hash" CHAR(64) NOT NULL,
    "response_snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cart_sync_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_email_key" ON "accounts"("email");

-- CreateIndex
CREATE INDEX "addresses_customer_id_idx" ON "addresses"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "products_product_code_key" ON "products"("product_code");

-- CreateIndex
CREATE INDEX "products_category_id_idx" ON "products"("category_id");

-- CreateIndex
CREATE INDEX "products_team_id_idx" ON "products"("team_id");

-- CreateIndex
CREATE INDEX "products_season_id_idx" ON "products"("season_id");

-- CreateIndex
CREATE INDEX "products_status_idx" ON "products"("status");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_id_product_id_key" ON "product_variants"("id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_product_id_size_key" ON "product_variants"("product_id", "size");

-- CreateIndex
CREATE INDEX "product_images_product_id_idx" ON "product_images"("product_id");

-- CreateIndex
CREATE INDEX "inventory_adjustments_variant_id_created_at_idx" ON "inventory_adjustments"("variant_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "coupons_code_key" ON "coupons"("code");

-- CreateIndex
CREATE INDEX "coupons_status_idx" ON "coupons"("status");

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_code_key" ON "orders"("order_code");

-- CreateIndex
CREATE INDEX "orders_customer_id_created_at_idx" ON "orders"("customer_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "orders_status_created_at_idx" ON "orders"("status", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "orders_customer_id_idempotency_key_key" ON "orders"("customer_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "order_status_histories_order_id_created_at_idx" ON "order_status_histories"("order_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "delivery_failures_order_id_idx" ON "delivery_failures"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "cod_payments_order_id_key" ON "cod_payments"("order_id");

-- CreateIndex
CREATE INDEX "notifications_recipient_account_id_created_at_idx" ON "notifications"("recipient_account_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "notifications_recipient_account_id_event_key_key" ON "notifications"("recipient_account_id", "event_key");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_actor_account_id_created_at_idx" ON "audit_logs"("actor_account_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_image_embeddings_product_image_id_key" ON "product_image_embeddings"("product_image_id");

-- CreateIndex
CREATE INDEX "embedding_histories_product_image_id_started_at_idx" ON "embedding_histories"("product_image_id", "started_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "system_configurations_config_key_key" ON "system_configurations"("config_key");

-- CreateIndex
CREATE INDEX "business_statistics_metric_type_statistic_date_idx" ON "business_statistics"("metric_type", "statistic_date");

-- CreateIndex
CREATE UNIQUE INDEX "business_statistics_statistic_date_metric_type_dimension_ty_key" ON "business_statistics"("statistic_date", "metric_type", "dimension_type", "dimension_key");

-- CreateIndex
CREATE UNIQUE INDEX "carts_customer_id_key" ON "carts"("customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_items_cart_id_variant_id_key" ON "cart_items"("cart_id", "variant_id");

-- CreateIndex
CREATE INDEX "cart_sync_requests_customer_id_created_at_idx" ON "cart_sync_requests"("customer_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "cart_sync_requests_customer_id_idempotency_key_key" ON "cart_sync_requests"("customer_id", "idempotency_key");

-- AddForeignKey
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_source_address_id_fkey" FOREIGN KEY ("source_address_id") REFERENCES "addresses"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_status_histories" ADD CONSTRAINT "order_status_histories_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_status_histories" ADD CONSTRAINT "order_status_histories_changed_by_account_id_fkey" FOREIGN KEY ("changed_by_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "delivery_failures" ADD CONSTRAINT "delivery_failures_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "delivery_failures" ADD CONSTRAINT "delivery_failures_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cod_payments" ADD CONSTRAINT "cod_payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cod_payments" ADD CONSTRAINT "cod_payments_confirmed_by_admin_id_fkey" FOREIGN KEY ("confirmed_by_admin_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_account_id_fkey" FOREIGN KEY ("recipient_account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_account_id_fkey" FOREIGN KEY ("actor_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "product_image_embeddings" ADD CONSTRAINT "product_image_embeddings_product_image_id_fkey" FOREIGN KEY ("product_image_id") REFERENCES "product_images"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "embedding_histories" ADD CONSTRAINT "embedding_histories_product_image_id_fkey" FOREIGN KEY ("product_image_id") REFERENCES "product_images"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "embedding_histories" ADD CONSTRAINT "embedding_histories_triggered_by_admin_id_fkey" FOREIGN KEY ("triggered_by_admin_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "system_configurations" ADD CONSTRAINT "system_configurations_updated_by_admin_id_fkey" FOREIGN KEY ("updated_by_admin_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cart_sync_requests" ADD CONSTRAINT "cart_sync_requests_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- Only one default address per customer
CREATE UNIQUE INDEX uq_addresses_one_default_per_customer
ON addresses (customer_id)
WHERE is_default = TRUE;

-- Only one primary image per product
CREATE UNIQUE INDEX uq_product_images_one_primary
ON product_images (product_id)
WHERE is_primary = TRUE;

-- Only one PROCESSING embedding history per product image
CREATE UNIQUE INDEX uq_embedding_history_one_processing
ON embedding_histories (product_image_id)
WHERE status = 'PROCESSING';
-- HNSW index for AI image similarity search
CREATE INDEX idx_product_image_embeddings_vector
ON product_image_embeddings
USING hnsw (embedding vector_cosine_ops)
WHERE embedding IS NOT NULL;
-- Ensure order item variant belongs to the specified product
ALTER TABLE order_items
ADD CONSTRAINT fk_order_items_variant_product
FOREIGN KEY (variant_id, product_id)
REFERENCES product_variants (id, product_id)
ON DELETE RESTRICT
ON UPDATE NO ACTION;
-- CHECK constraints: Product
ALTER TABLE products
ADD CONSTRAINT chk_products_price_non_negative
CHECK (price >= 0);

ALTER TABLE products
ADD CONSTRAINT chk_products_shirt_type
CHECK (shirt_type IN ('HOME', 'AWAY', 'THIRD', 'GOALKEEPER', 'TRAINING'));

-- CHECK constraints: ProductVariant
ALTER TABLE product_variants
ADD CONSTRAINT chk_product_variants_stock_non_negative
CHECK (stock_quantity >= 0);

-- CHECK constraints: ProductImage
ALTER TABLE product_images
ADD CONSTRAINT chk_product_images_display_order_non_negative
CHECK (display_order >= 0);

-- CHECK constraints: CartItem
ALTER TABLE cart_items
ADD CONSTRAINT chk_cart_items_quantity_positive
CHECK (quantity > 0);
-- CHECK constraints: InventoryAdjustment
ALTER TABLE inventory_adjustments
ADD CONSTRAINT chk_inventory_adjustments_quantities_non_negative
CHECK (quantity_before >= 0 AND quantity_after >= 0);

ALTER TABLE inventory_adjustments
ADD CONSTRAINT chk_inventory_adjustments_quantities_different
CHECK (quantity_before <> quantity_after);

ALTER TABLE inventory_adjustments
ADD CONSTRAINT chk_inventory_adjustments_source_admin
CHECK (
    (source_type = 'MANUAL' AND admin_id IS NOT NULL AND order_id IS NULL)
    OR
    (source_type <> 'MANUAL' AND admin_id IS NULL)
);
-- CHECK constraints: Order
ALTER TABLE orders
ADD CONSTRAINT chk_orders_amounts_non_negative
CHECK (
    subtotal >= 0
    AND discount_amount >= 0
    AND shipping_fee >= 0
    AND total_amount >= 0
);

ALTER TABLE orders
ADD CONSTRAINT chk_orders_discount_not_exceed_subtotal
CHECK (discount_amount <= subtotal);

ALTER TABLE orders
ADD CONSTRAINT chk_orders_total_amount
CHECK (total_amount = subtotal - discount_amount + shipping_fee);

ALTER TABLE orders
ADD CONSTRAINT chk_orders_payment_status
CHECK (
    payment_status = 'UNPAID'
    OR (payment_status = 'PAID' AND status = 'DELIVERED')
);

-- CHECK constraints: OrderItem
ALTER TABLE order_items
ADD CONSTRAINT chk_order_items_amounts_non_negative
CHECK (unit_price >= 0 AND line_total >= 0);

ALTER TABLE order_items
ADD CONSTRAINT chk_order_items_quantity_positive
CHECK (quantity > 0);

ALTER TABLE order_items
ADD CONSTRAINT chk_order_items_line_total
CHECK (line_total = unit_price::BIGINT * quantity);
-- CHECK constraints: Coupon
ALTER TABLE coupons
ADD CONSTRAINT chk_coupons_discount_value_positive
CHECK (discount_value > 0);

ALTER TABLE coupons
ADD CONSTRAINT chk_coupons_min_order_amount_non_negative
CHECK (min_order_amount >= 0);

ALTER TABLE coupons
ADD CONSTRAINT chk_coupons_max_discount_amount_positive
CHECK (max_discount_amount IS NULL OR max_discount_amount > 0);

ALTER TABLE coupons
ADD CONSTRAINT chk_coupons_usage_limit_positive
CHECK (usage_limit IS NULL OR usage_limit > 0);

ALTER TABLE coupons
ADD CONSTRAINT chk_coupons_used_count_valid
CHECK (
    used_count >= 0
    AND (usage_limit IS NULL OR used_count <= usage_limit)
);

ALTER TABLE coupons
ADD CONSTRAINT chk_coupons_end_after_start
CHECK (end_at > start_at);
-- CHECK constraints: Notification
ALTER TABLE notifications
ADD CONSTRAINT chk_notifications_read_status
CHECK (
    (is_read = FALSE AND read_at IS NULL)
    OR
    (is_read = TRUE AND read_at IS NOT NULL)
);

-- CHECK constraints: CODPayment
ALTER TABLE cod_payments
ADD CONSTRAINT chk_cod_payments_amount_non_negative
CHECK (amount >= 0);
-- CHECK constraints: ProductImageEmbedding
ALTER TABLE product_image_embeddings
ADD CONSTRAINT chk_product_image_embeddings_model_consistency
CHECK (
    (embedding IS NULL AND model_name IS NULL)
    OR
    (embedding IS NOT NULL AND model_name IS NOT NULL)
);

-- CHECK constraints: EmbeddingHistory
ALTER TABLE embedding_histories
ADD CONSTRAINT chk_embedding_histories_status_consistency
CHECK (
    (status = 'PROCESSING' AND completed_at IS NULL AND error_message IS NULL)
    OR
    (status = 'SUCCESS' AND completed_at IS NOT NULL AND error_message IS NULL)
    OR
    (status = 'FAILED' AND completed_at IS NOT NULL AND error_message IS NOT NULL)
);

ALTER TABLE embedding_histories
ADD CONSTRAINT chk_embedding_histories_completed_after_started
CHECK (
    completed_at IS NULL OR completed_at >= started_at
);
-- CHECK constraints: BusinessStatistic
ALTER TABLE business_statistics
ADD CONSTRAINT chk_business_statistics_metric_value_non_negative
CHECK (metric_value >= 0);