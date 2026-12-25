-- Unit of measure shown and edited in Product management.
ALTER TABLE products
ADD COLUMN unit VARCHAR(30) NOT NULL DEFAULT 'Cái';

ALTER TABLE products
ADD CONSTRAINT chk_products_unit_not_blank
CHECK (btrim(unit) <> '');
