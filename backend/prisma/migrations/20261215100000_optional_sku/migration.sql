-- AlterTable
ALTER TABLE "order_items" ALTER COLUMN "sku" DROP NOT NULL;

-- AlterTable
ALTER TABLE "products" ALTER COLUMN "sku" DROP NOT NULL;
