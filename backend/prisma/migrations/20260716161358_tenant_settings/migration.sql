-- CreateEnum
CREATE TYPE "InventoryPolicy" AS ENUM ('HYBRID', 'TRACKED', 'UNLIMITED');

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "inventoryPolicy" "InventoryPolicy" NOT NULL DEFAULT 'HYBRID',
ADD COLUMN     "paymentConfig" JSONB;
