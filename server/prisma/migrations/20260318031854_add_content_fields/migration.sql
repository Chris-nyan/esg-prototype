-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "blockchainLog" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "contentIndex" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "evidenceDocs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "introduction" TEXT;
