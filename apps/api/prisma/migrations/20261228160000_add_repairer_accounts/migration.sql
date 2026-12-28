-- CreateEnum
CREATE TYPE "RepairerStatus" AS ENUM ('PENDING', 'ACTIVE', 'REFUSED');

-- CreateTable
CREATE TABLE "Boutique" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Boutique_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Repairer" (
    "id" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "status" "RepairerStatus" NOT NULL DEFAULT 'PENDING',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "boutiqueId" TEXT NOT NULL,
    "identifier" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Repairer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patente" (
    "repairerId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Patente_pkey" PRIMARY KEY ("repairerId")
);

-- CreateTable
CREATE TABLE "Session" (
    "tokenHash" TEXT NOT NULL,
    "repairerId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateIndex
CREATE UNIQUE INDEX "Repairer_number_key" ON "Repairer"("number");

-- CreateIndex
CREATE UNIQUE INDEX "Repairer_email_key" ON "Repairer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Repairer_whatsapp_key" ON "Repairer"("whatsapp");

-- CreateIndex
CREATE UNIQUE INDEX "Repairer_identifier_key" ON "Repairer"("identifier");

-- CreateIndex
CREATE INDEX "Repairer_boutiqueId_status_idx" ON "Repairer"("boutiqueId", "status");

-- CreateIndex
CREATE INDEX "Session_repairerId_idx" ON "Session"("repairerId");

-- AddForeignKey
ALTER TABLE "Repairer" ADD CONSTRAINT "Repairer_boutiqueId_fkey" FOREIGN KEY ("boutiqueId") REFERENCES "Boutique"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Patente" ADD CONSTRAINT "Patente_repairerId_fkey" FOREIGN KEY ("repairerId") REFERENCES "Repairer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_repairerId_fkey" FOREIGN KEY ("repairerId") REFERENCES "Repairer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The five Flycom shops
INSERT INTO "Boutique" ("id", "name") VALUES
  ('tunis', 'Tunis'),
  ('sousse', 'Sousse'),
  ('sfax', 'Sfax'),
  ('nabeul', 'Nabeul'),
  ('gabes', 'Gabès');
