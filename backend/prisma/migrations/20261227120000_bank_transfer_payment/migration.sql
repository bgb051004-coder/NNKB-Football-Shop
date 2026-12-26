ALTER TYPE "payment_method" ADD VALUE 'BANK_TRANSFER';

ALTER TABLE "orders"
  DROP CONSTRAINT IF EXISTS "chk_orders_payment_status";

ALTER TABLE "orders"
  ADD CONSTRAINT "chk_orders_payment_status"
  CHECK (
    payment_status = 'UNPAID'
    OR (
      payment_status = 'PAID'
      AND (
        (payment_method = 'COD' AND status = 'DELIVERED')
        OR payment_method = 'BANK_TRANSFER'
      )
    )
  );

CREATE TABLE "bank_transfer_payments" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "reported_at" TIMESTAMPTZ(3),
  "reported_by_customer_id" UUID,
  "confirmed_at" TIMESTAMPTZ(3),
  "confirmed_by_admin_id" UUID,
  "confirmed_amount" BIGINT,
  "transfer_reference" VARCHAR(100),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "bank_transfer_payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "bank_transfer_payments_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT "chk_bank_transfer_confirmation"
    CHECK (
      ("confirmed_at" IS NULL AND "confirmed_by_admin_id" IS NULL AND "confirmed_amount" IS NULL)
      OR
      ("confirmed_at" IS NOT NULL AND "confirmed_by_admin_id" IS NOT NULL AND "confirmed_amount" IS NOT NULL AND "confirmed_amount" >= 0)
    )
);

CREATE UNIQUE INDEX "bank_transfer_payments_order_id_key"
  ON "bank_transfer_payments"("order_id");
