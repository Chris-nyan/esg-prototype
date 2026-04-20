-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "coverImage" TEXT,
ADD COLUMN     "coverLayout" TEXT,
ADD COLUMN     "logoUrl" TEXT;

-- CreateTable
CREATE TABLE "DisclosureResponse" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "disclosureId" TEXT NOT NULL,
    "answer" TEXT,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "evidenceUrls" TEXT[],
    "comments" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DisclosureResponse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DisclosureResponse_reportId_disclosureId_key" ON "DisclosureResponse"("reportId", "disclosureId");

-- AddForeignKey
ALTER TABLE "DisclosureResponse" ADD CONSTRAINT "DisclosureResponse_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
