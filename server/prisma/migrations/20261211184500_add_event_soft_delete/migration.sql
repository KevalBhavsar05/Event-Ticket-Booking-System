-- AlterTable
ALTER TABLE "events"
ADD COLUMN "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "events_is_deleted_idx" ON "events"("is_deleted");
