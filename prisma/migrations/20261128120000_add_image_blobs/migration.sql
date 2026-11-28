-- CreateTable
CREATE TABLE "image_blobs" (
    "image_id" UUID NOT NULL,
    "data" BYTEA NOT NULL,
    "content_type" TEXT NOT NULL DEFAULT 'image/webp',
    "byte_size" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "checksum" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "image_blobs_pkey" PRIMARY KEY ("image_id")
);

-- CreateIndex
CREATE INDEX "image_blobs_checksum_idx" ON "image_blobs"("checksum");

-- AddForeignKey
ALTER TABLE "image_blobs" ADD CONSTRAINT "image_blobs_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "images"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- El CHECK original exigía exactamente una de object_key/sample_url y
-- rechazaría las imágenes guardadas en la base de datos.
ALTER TABLE "images" DROP CONSTRAINT IF EXISTS "images_check";
ALTER TABLE "images" ADD CONSTRAINT "images_source_check"
  CHECK (num_nonnulls("object_key", "sample_url") <= 1);
