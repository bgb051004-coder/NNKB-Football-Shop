ALTER TABLE product_images
ADD COLUMN pending_is_primary BOOLEAN;

ALTER TABLE product_images
ADD CONSTRAINT chk_product_images_pending_primary
CHECK (
    pending_is_primary IS NOT TRUE
    OR pending_image_url IS NOT NULL
    OR embedding_status IN ('PENDING', 'PROCESSING')
);

CREATE UNIQUE INDEX uq_product_images_one_pending_primary
ON product_images (product_id)
WHERE pending_is_primary = TRUE;