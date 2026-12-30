-- CreateEnum
CREATE TYPE "CreditEntryKind" AS ENUM ('OPENING', 'PAYMENT');

-- AlterTable
ALTER TABLE "Repairer" ADD COLUMN     "creditLimit" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "debt" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "isCreditWatched" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "proUntil" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "CreditEntry" (
    "id" TEXT NOT NULL,
    "repairerId" TEXT NOT NULL,
    "kind" "CreditEntryKind" NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" "PaymentMethod",
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledById" TEXT,
    "cancelledAt" TIMESTAMP(3),

    CONSTRAINT "CreditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CreditEntry_repairerId_createdAt_idx" ON "CreditEntry"("repairerId", "createdAt");

-- AddForeignKey
ALTER TABLE "CreditEntry" ADD CONSTRAINT "CreditEntry_repairerId_fkey" FOREIGN KEY ("repairerId") REFERENCES "Repairer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditEntry" ADD CONSTRAINT "CreditEntry_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditEntry" ADD CONSTRAINT "CreditEntry_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "Staff"("id") ON DELETE SET NULL ON UPDATE CASCADE;
