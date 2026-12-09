-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "sheet_exported_at" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "order_sheets" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "spreadsheet_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "tab_title" TEXT NOT NULL,
    "connected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_error" TEXT,
    "last_error_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_sheets_store_id_key" ON "order_sheets"("store_id");

-- AddForeignKey
ALTER TABLE "order_sheets" ADD CONSTRAINT "order_sheets_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
