ALTER TABLE "orders" ADD COLUMN "stripe_session_id" TEXT;
CREATE UNIQUE INDEX "orders_stripe_session_id_key" ON "orders"("stripe_session_id");
