-- Aborta si quedan imágenes que solo apuntaban a S3: eliminarlas dejaría
-- filas sin origen y el catálogo mostraría huecos.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "images" WHERE "object_key" IS NOT NULL) THEN
    RAISE EXCEPTION 'Hay imágenes en S3 sin migrar; conviértelas o bórralas antes de aplicar esta migración.';
  END IF;
END $$;

-- El CHECK hacía referencia a object_key.
ALTER TABLE "images" DROP CONSTRAINT IF EXISTS "images_source_check";

-- DropIndex
DROP INDEX IF EXISTS "images_object_key_key";

-- AlterTable
ALTER TABLE "images" DROP COLUMN "object_key";

-- DropTable
DROP TABLE IF EXISTS "media_cleanup";
