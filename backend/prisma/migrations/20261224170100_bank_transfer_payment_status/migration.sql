-- COD orders are still paid only on delivery. Bank transfers are paid upfront.
ALTER TABLE orders
DROP CONSTRAINT chk_orders_payment_status;

ALTER TABLE orders
ADD CONSTRAINT chk_orders_payment_status
CHECK (
    payment_status = 'UNPAID'
    OR (payment_status = 'PAID' AND (status = 'DELIVERED' OR payment_method = 'BANK_TRANSFER'))
);
