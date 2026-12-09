-- Wilaya orders (DZD stores) are placed with a phone number and no email.
ALTER TABLE "orders" ALTER COLUMN "customer_email" DROP NOT NULL;
