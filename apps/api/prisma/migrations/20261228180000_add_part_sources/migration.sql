-- CreateEnum
CREATE TYPE "PartSource" AS ENUM ('STOCK', 'SUPPLIER');

-- DropIndex
DROP INDEX "RepairPart_repairId_idx";

-- AlterTable
ALTER TABLE "RepairPart" ADD COLUMN     "purchasePrice" INTEGER,
ADD COLUMN     "receivedAt" TIMESTAMP(3),
ADD COLUMN     "source" "PartSource",
ADD COLUMN     "supplierName" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "RepairPart_repairId_fault_key" ON "RepairPart"("repairId", "fault");
