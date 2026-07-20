-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "color" TEXT,
ADD COLUMN     "colorGroupId" TEXT,
ADD COLUMN     "colorHex" TEXT;

-- CreateIndex
CREATE INDEX "Product_colorGroupId_idx" ON "Product"("colorGroupId");
