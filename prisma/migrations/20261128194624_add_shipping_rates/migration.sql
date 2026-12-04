-- CreateTable
CREATE TABLE "shipping_rates" (
    "id" UUID NOT NULL,
    "zone" TEXT NOT NULL,
    "country" VARCHAR(2) NOT NULL,
    "postal_prefixes" TEXT[],
    "price_cents" INTEGER NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "shipping_rates_pkey" PRIMARY KEY ("id")
);
