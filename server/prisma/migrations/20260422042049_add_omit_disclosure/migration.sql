-- AlterTable
ALTER TABLE "DisclosureResponse" ADD COLUMN     "isOmitted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "omissionReason" TEXT;
