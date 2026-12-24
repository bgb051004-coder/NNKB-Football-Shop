-- Kept in its own migration: PostgreSQL cannot use a new enum value in the
-- transaction that adds it.
ALTER TYPE "payment_method" ADD VALUE 'BANK_TRANSFER';
