-- Booking & Trip API — schedule + bao xe waiting fields on Order

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "scheduledAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN "pickupSoonMin" INTEGER;
ALTER TABLE "Order" ADD COLUMN "waitHours" INTEGER;
