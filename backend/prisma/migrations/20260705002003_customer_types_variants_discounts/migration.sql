/*
  Warnings:

  - You are about to drop the column `volumePriceRules` on the `Product` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "CustomerType" AS ENUM ('REGULAR', 'WHOLESALE', 'VIP');

-- CreateEnum
CREATE TYPE "ProductUnitType" AS ENUM ('PIECE', 'BOX');

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "defaultInventoryMode" "InventoryMode";

-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "customerType" "CustomerType" NOT NULL DEFAULT 'REGULAR';

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "volumePriceRules",
ADD COLUMN     "customerTypeDiscounts" JSONB,
ADD COLUMN     "piecesPerBox" INTEGER,
ADD COLUMN     "unitType" "ProductUnitType" NOT NULL DEFAULT 'PIECE',
ADD COLUMN     "visibleTo" "CustomerType"[],
ADD COLUMN     "volumeDiscounts" JSONB;

-- CreateTable
CREATE TABLE "VariantGroup" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VariantGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VariantOption" (
    "id" TEXT NOT NULL,
    "variantGroupId" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "VariantOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantOptionId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VariantGroup_tenantId_idx" ON "VariantGroup"("tenantId");

-- CreateIndex
CREATE INDEX "VariantGroup_categoryId_idx" ON "VariantGroup"("categoryId");

-- CreateIndex
CREATE INDEX "VariantOption_variantGroupId_idx" ON "VariantOption"("variantGroupId");

-- CreateIndex
CREATE INDEX "ProductVariant_productId_idx" ON "ProductVariant"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_productId_variantOptionId_key" ON "ProductVariant"("productId", "variantOptionId");

-- AddForeignKey
ALTER TABLE "VariantGroup" ADD CONSTRAINT "VariantGroup_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantGroup" ADD CONSTRAINT "VariantGroup_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantOption" ADD CONSTRAINT "VariantOption_variantGroupId_fkey" FOREIGN KEY ("variantGroupId") REFERENCES "VariantGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_variantOptionId_fkey" FOREIGN KEY ("variantOptionId") REFERENCES "VariantOption"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
