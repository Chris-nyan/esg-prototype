-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "compPlanKey" TEXT,
ADD COLUMN     "compPlanUntil" TIMESTAMP(3),
ADD COLUMN     "creditBalance" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "creditPeriodEnd" TIMESTAMP(3),
ADD COLUMN     "freeCreditsGrantedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "CreditTransaction" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "refType" TEXT,
    "refId" TEXT,
    "actorId" TEXT,
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditOutput" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "refType" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "rows" INTEGER NOT NULL,
    "credits" INTEGER NOT NULL,
    "signature" TEXT NOT NULL,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditOutput_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CreditTransaction_companyId_createdAt_idx" ON "CreditTransaction"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "CreditOutput_companyId_refType_refId_format_signature_idx" ON "CreditOutput"("companyId", "refType", "refId", "format", "signature");

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditOutput" ADD CONSTRAINT "CreditOutput_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Launch offer: companies that existed before credits get Standard free for 90 days
-- (unless they already pay). Credits are granted lazily on first use.
UPDATE "Company"
SET "compPlanKey" = 'standard', "compPlanUntil" = NOW() + INTERVAL '90 days'
WHERE "subscriptionStatus" NOT IN ('active', 'trialing');
