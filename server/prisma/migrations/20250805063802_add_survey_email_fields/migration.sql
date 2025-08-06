-- AlterTable
ALTER TABLE "Survey" ADD COLUMN     "emailContent" TEXT,
ADD COLUMN     "emailHeadline" TEXT,
ADD COLUMN     "emailSubject" TEXT,
ADD COLUMN     "title" TEXT,
ALTER COLUMN "status" SET DEFAULT 'awaiting';
