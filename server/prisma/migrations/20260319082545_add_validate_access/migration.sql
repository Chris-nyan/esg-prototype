/*
  Warnings:

  - A unique constraint covering the columns `[validationToken]` on the table `Report` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "validationToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Report_validationToken_key" ON "Report"("validationToken");
