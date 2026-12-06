-- CreateEnum
CREATE TYPE "ComplaintMediaStage" AS ENUM ('BEFORE', 'AFTER');

-- AlterTable
ALTER TABLE "ComplaintMedia" ADD COLUMN     "caption" TEXT,
ADD COLUMN     "checksum" TEXT,
ADD COLUMN     "stage" "ComplaintMediaStage" NOT NULL DEFAULT 'BEFORE';

-- CreateIndex
CREATE INDEX "ComplaintMedia_complaintId_stage_createdAt_idx" ON "ComplaintMedia"("complaintId", "stage", "createdAt");

-- CreateIndex
CREATE INDEX "ComplaintMedia_complaintId_stage_checksum_idx" ON "ComplaintMedia"("complaintId", "stage", "checksum");
