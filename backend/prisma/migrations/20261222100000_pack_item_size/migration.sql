-- Packs: the owner types each item's size ("10 ml") instead of picking one of
-- the product's choices, and a pack keeps its own stock.
ALTER TABLE "pack_items" ADD COLUMN "size" TEXT;

-- Keep what existing packs hold: the choice's name becomes the size.
UPDATE "pack_items" AS pi
SET "size" = CASE WHEN v."label2" IS NULL THEN v."label" ELSE v."label" || ' / ' || v."label2" END
FROM "product_variants" AS v
WHERE pi."variant_id" = v."id";

ALTER TABLE "pack_items" DROP CONSTRAINT "pack_items_variant_id_fkey";
ALTER TABLE "pack_items" DROP COLUMN "variant_id";
