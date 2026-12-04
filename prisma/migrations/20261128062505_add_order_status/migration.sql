-- Reviewed conversion of the generated migration: keep existing order states.
-- If a legacy value is unsupported, the cast fails and requires explicit review.
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'COMPLETE', 'CANCELED');
ALTER TABLE "orders" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "orders" ALTER COLUMN "status" TYPE "OrderStatus" USING "status"::"OrderStatus";
ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'PENDING';
