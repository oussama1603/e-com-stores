-- Storefront checkout: confirmation token, currency, shipping and payment method on orders.

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('CASH_ON_DELIVERY', 'CARD');

-- AlterTable: token and currency are added as nullable, backfilled, then made required.
ALTER TABLE "orders" ADD COLUMN     "access_token" TEXT,
ADD COLUMN     "currency" TEXT,
ADD COLUMN     "payment_method" "payment_method" NOT NULL DEFAULT 'CASH_ON_DELIVERY',
ADD COLUMN     "shipping_cost" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "shipping_method_name" TEXT;

UPDATE "orders" SET "access_token" = gen_random_uuid()::text WHERE "access_token" IS NULL;
UPDATE "orders" AS o SET "currency" = s."currency" FROM "stores" AS s WHERE o."store_id" = s."id" AND o."currency" IS NULL;

ALTER TABLE "orders" ALTER COLUMN "access_token" SET NOT NULL;
ALTER TABLE "orders" ALTER COLUMN "currency" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "orders_access_token_key" ON "orders"("access_token");
