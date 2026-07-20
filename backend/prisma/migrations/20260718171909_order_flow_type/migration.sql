-- CreateEnum
CREATE TYPE "OrderFlowType" AS ENUM ('PAYMENT_FIRST', 'PACK_FIRST');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "flowType" "OrderFlowType" NOT NULL DEFAULT 'PAYMENT_FIRST';
