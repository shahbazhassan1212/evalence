CREATE TYPE "AnalysisStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

ALTER TABLE "analysis_history"
ADD COLUMN "requestId" TEXT,
ADD COLUMN "processingStatus" "AnalysisStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "processingError" TEXT,
ADD COLUMN "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "completedAt" TIMESTAMP(3);

UPDATE "analysis_history"
SET
  "requestId" = COALESCE("requestId", "id"),
  "processingStatus" = CASE
    WHEN "gestureSuccess" = true THEN 'COMPLETED'::"AnalysisStatus"
    ELSE 'FAILED'::"AnalysisStatus"
  END,
  "startedAt" = COALESCE("startedAt", "createdAt"),
  "completedAt" = CASE
    WHEN "gestureSuccess" = true THEN COALESCE("completedAt", "createdAt")
    ELSE "completedAt"
  END;

ALTER TABLE "analysis_history"
ALTER COLUMN "requestId" SET NOT NULL;

CREATE UNIQUE INDEX "analysis_history_requestId_key" ON "analysis_history"("requestId");
CREATE INDEX "analysis_history_processingStatus_idx" ON "analysis_history"("processingStatus");
