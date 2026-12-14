-- CreateTable
CREATE TABLE "CarbonSite" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'TH',
    "address" TEXT,
    "gridFactor" DOUBLE PRECISION,
    "gridFactorSource" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CarbonSite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarbonInventory" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "baseYear" INTEGER,
    "baseYearNote" TEXT,
    "boundary" TEXT NOT NULL DEFAULT 'operational_control',
    "gwpSet" TEXT NOT NULL DEFAULT 'AR5',
    "intensityLabel" TEXT,
    "intensityValue" DOUBLE PRECISION,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "lockedAt" TIMESTAMP(3),
    "lockedById" TEXT,
    "lockedTotals" JSONB,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CarbonInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarbonActivity" (
    "id" TEXT NOT NULL,
    "inventoryId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "sourceType" TEXT NOT NULL,
    "itemKey" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "dataQuality" TEXT NOT NULL DEFAULT 'measured',
    "origin" TEXT NOT NULL DEFAULT 'manual',
    "evidenceUrl" TEXT,
    "note" TEXT,
    "scope" INTEGER NOT NULL,
    "co2Kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ch4Kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "n2oKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hfcCo2eKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "co2eKg" DOUBLE PRECISION NOT NULL,
    "calc" JSONB NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CarbonActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarbonFactor" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "region" TEXT NOT NULL DEFAULT 'GLOBAL',
    "version" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "source" TEXT NOT NULL,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CarbonFactor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CarbonSite_companyId_idx" ON "CarbonSite"("companyId");

-- CreateIndex
CREATE INDEX "CarbonInventory_companyId_idx" ON "CarbonInventory"("companyId");

-- CreateIndex
CREATE INDEX "CarbonActivity_inventoryId_idx" ON "CarbonActivity"("inventoryId");

-- CreateIndex
CREATE INDEX "CarbonActivity_companyId_idx" ON "CarbonActivity"("companyId");

-- CreateIndex
CREATE INDEX "CarbonFactor_key_region_isActive_idx" ON "CarbonFactor"("key", "region", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CarbonFactor_key_region_version_key" ON "CarbonFactor"("key", "region", "version");

-- AddForeignKey
ALTER TABLE "CarbonSite" ADD CONSTRAINT "CarbonSite_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarbonInventory" ADD CONSTRAINT "CarbonInventory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarbonActivity" ADD CONSTRAINT "CarbonActivity_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "CarbonInventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarbonActivity" ADD CONSTRAINT "CarbonActivity_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "CarbonSite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

