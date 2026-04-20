-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "validatedAt" TIMESTAMP(3),
ADD COLUMN     "validationComment" TEXT,
ADD COLUMN     "validationSentAt" TIMESTAMP(3),
ADD COLUMN     "validationStatus" TEXT;
