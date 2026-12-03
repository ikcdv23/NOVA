# Pruebas y migraciones · retos 06 y 26

[← MVP](README.md)

## Entorno aislado

No copies el `.env` conectado a Neon para estas pruebas. En una terminal PowerShell:

```powershell
pnpm install --frozen-lockfile
pnpm exec tsx scripts/qa-database.ts
```

Déjala abierta. En otra terminal, dentro de esta rama:

```powershell
$env:DATABASE_URL='postgresql://nova_qa:local_qa_only@127.0.0.1:55439/nova_qa'
pnpm exec prisma migrate deploy
pnpm exec prisma generate
pnpm exec tsx scripts/qa-fixtures.ts
$env:DEMO_MODE='false'
$env:BETTER_AUTH_SECRET='qa-development-secret-minimum-32-characters'
$env:BETTER_AUTH_URL='http://localhost:3001'
$env:EMAIL_MODE='test'
$env:PAYMENT_MODE='simulation'
pnpm dev --port 3001
```

Los correos de prueba aparecen solo en `.qa/mailbox.jsonl`, excluido de Git. No hay un endpoint público para leerlos. La cuenta admin de las fixtures está documentada en `scripts/qa-fixtures.ts` y solo se crea en esa base local.

Para ejecutar las pruebas en otra terminal:

```powershell
$env:NOVA_TEST_DATABASE_URL='postgresql://nova_qa:local_qa_only@127.0.0.1:55439/nova_qa'
$env:NODE_OPTIONS='--conditions=react-server'
pnpm test
Remove-Item Env:NODE_OPTIONS
pnpm exec playwright test tests/mvp.e2e.ts
pnpm run typecheck
pnpm build
```

El test antiguo de fotografías necesita además MinIO o el stub S3 local; consultad `tests/fixtures/s3-server.mjs`. Un stub comprueba nuestro flujo, no acredita que el bucket real esté configurado.

## Cómo se generó la migración

Primero se editó `prisma/schema.prisma`. Se intentó `prisma migrate dev --create-only`; este terminal fue detectado como no interactivo. Por eso **Prisma generó el SQL** con `migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script --output ...`, comparando exclusivamente la base local ya migrada con el esquema. Después se revisó el resultado y se aplicó con `migrate deploy` en esa base.

En vuestro terminal interactivo, el flujo habitual sigue siendo:

```sh
pnpm exec prisma migrate dev --name nombre_del_cambio
pnpm exec prisma generate
```

También se corrige la migración de estados de la PR #13: convierte la columna existente mediante `USING`, en lugar de borrarla. **Esta migración aún no se había aplicado en la producción revisada.** Si alguien la aplicó localmente con el contenido anterior, tendrá otro checksum: revisad su historial antes de continuar. No reseteéis una base compartida ni marquéis migraciones como aplicadas para ocultar el conflicto.

Antes de producción: copia verificada, comprobación del historial y ensayo de migración en una copia. Esta entrega no ejecuta migraciones ni seeds remotos.

Referencia: [Prisma Migrate](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production).
