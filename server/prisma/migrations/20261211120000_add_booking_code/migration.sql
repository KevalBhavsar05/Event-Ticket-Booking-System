-- AlterTable: safely add unique booking_code column with backfill for any existing bookings
ALTER TABLE "bookings" ADD COLUMN "booking_code" TEXT;

UPDATE "bookings"
SET "booking_code" = 'BKG-' || UPPER(SUBSTRING(REPLACE("id", '-', ''), 1, 8))
WHERE "booking_code" IS NULL;

ALTER TABLE "bookings" ALTER COLUMN "booking_code" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "bookings_booking_code_key" ON "bookings"("booking_code");
