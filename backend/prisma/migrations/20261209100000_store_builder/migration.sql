-- Store builder: storefront address, theme, settings, logo and shipping methods.

-- AlterTable: subdomain is added as nullable, backfilled from the slug, then made required.
ALTER TABLE "stores" ADD COLUMN     "custom_domain" TEXT,
ADD COLUMN     "logo_storage_key" TEXT,
ADD COLUMN     "logo_url" TEXT,
ADD COLUMN     "settings" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "subdomain" TEXT,
ADD COLUMN     "theme" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "theme_draft" JSONB;

UPDATE "stores" SET "subdomain" = "slug" WHERE "subdomain" IS NULL;

ALTER TABLE "stores" ALTER COLUMN "subdomain" SET NOT NULL;

-- CreateTable
CREATE TABLE "shipping_methods" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "price" DECIMAL(12,2) NOT NULL,
    "min_days" INTEGER,
    "max_days" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_methods_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shipping_methods_store_id_position_idx" ON "shipping_methods"("store_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "stores_subdomain_key" ON "stores"("subdomain");

-- CreateIndex
CREATE UNIQUE INDEX "stores_custom_domain_key" ON "stores"("custom_domain");

-- AddForeignKey
ALTER TABLE "shipping_methods" ADD CONSTRAINT "shipping_methods_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
