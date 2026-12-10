-- AlterTable
ALTER TABLE "products" ADD COLUMN     "option2_name" TEXT,
ADD COLUMN     "swatches" JSONB;

-- AlterTable
ALTER TABLE "product_variants" ADD COLUMN     "label2" TEXT;
