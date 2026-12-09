-- Shoppers no longer have accounts: every order is a guest order.

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_customer_id_fkey";

-- DropIndex
DROP INDEX "orders_customer_id_created_at_idx";

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "customer_id";

-- DropTable
DROP TABLE "customer_addresses";

-- DropTable
DROP TABLE "customers";
