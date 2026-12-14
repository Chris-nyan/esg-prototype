-- AlterTable
ALTER TABLE "CarbonInventory" ADD COLUMN     "screening" JSONB,
ADD COLUMN     "verification" TEXT;

-- AlterTable
ALTER TABLE "CarbonSite" ADD COLUMN     "entityId" TEXT,
ADD COLUMN     "siteType" TEXT NOT NULL DEFAULT 'office';

-- CreateTable
CREATE TABLE "CarbonEntity" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownershipPct" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CarbonEntity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CarbonChangeLog" (
    "id" TEXT NOT NULL,
    "inventoryId" TEXT NOT NULL,
    "actorId" TEXT,
    "actorEmail" TEXT,
    "action" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CarbonChangeLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CarbonEntity_companyId_idx" ON "CarbonEntity"("companyId");

-- CreateIndex
CREATE INDEX "CarbonChangeLog_inventoryId_createdAt_idx" ON "CarbonChangeLog"("inventoryId", "createdAt");

-- AddForeignKey
ALTER TABLE "CarbonSite" ADD CONSTRAINT "CarbonSite_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "CarbonEntity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarbonEntity" ADD CONSTRAINT "CarbonEntity_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CarbonChangeLog" ADD CONSTRAINT "CarbonChangeLog_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "CarbonInventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

