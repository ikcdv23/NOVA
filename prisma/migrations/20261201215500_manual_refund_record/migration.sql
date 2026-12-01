-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "refund_reference" TEXT,
ADD COLUMN     "refunded_at" TIMESTAMP(3),
ADD COLUMN     "restocked_at" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "orders_refund_reference_key" ON "orders"("refund_reference");
