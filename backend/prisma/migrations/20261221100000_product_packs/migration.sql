-- Packs: products sold together for one price.
ALTER TABLE "products" ADD COLUMN "is_pack" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "order_items" ADD COLUMN "pack_contents" JSONB;

CREATE TABLE "pack_items" (
    "id" TEXT NOT NULL,
    "pack_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "variant_id" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "pack_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "pack_items_pack_id_position_idx" ON "pack_items"("pack_id", "position");
CREATE INDEX "pack_items_product_id_idx" ON "pack_items"("product_id");

ALTER TABLE "pack_items" ADD CONSTRAINT "pack_items_pack_id_fkey" FOREIGN KEY ("pack_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "pack_items" ADD CONSTRAINT "pack_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pack_items" ADD CONSTRAINT "pack_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
