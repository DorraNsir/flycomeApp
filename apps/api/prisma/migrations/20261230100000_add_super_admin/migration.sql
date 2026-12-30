-- CreateEnum
CREATE TYPE "StaffRole" AS ENUM ('SUPER_ADMIN');

-- AlterTable
ALTER TABLE "Repairer" ADD COLUMN     "seenAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "staffId" TEXT,
ALTER COLUMN "repairerId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Staff" (
    "id" TEXT NOT NULL,
    "role" "StaffRole" NOT NULL,
    "identifier" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Staff_identifier_key" ON "Staff"("identifier");

-- CreateIndex
CREATE INDEX "Session_staffId_idx" ON "Session"("staffId");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A session belongs to a repairer or to a staff member, never to both or none.
ALTER TABLE "Session" ADD CONSTRAINT "Session_owner_check" CHECK (num_nonnulls("repairerId", "staffId") = 1);
