# Prisma en NOVA

[← Documentación](../docs/README.md) · [Mapa de retos](../docs/MAPA-RETOS.md) · Referencia para los retos 06–08.

> Esta rama usa Prisma Migrate. Consultad [Pedidos y Prisma paso a paso](../docs/PEDIDOS-PRISMA-PASO-A-PASO.md) antes de migrar una base existente creada con el sistema anterior.

Este directorio sirve para aprender y documentar el esquema de PostgreSQL de NOVA.

## Estado actual

- Prisma Client 7 está integrado para PostgreSQL con `@prisma/adapter-pg` y
  se comparte desde `src/lib/prisma.ts`.
- `npm install` y `npm run build` ejecutan `prisma generate`; el cliente
  generado en `src/generated/` no se versiona.
- `schema.prisma` describe las tablas que ya crea
  `db/migrations/001_initial.sql`.
- NOVA conserva `pg` mediante `src/lib/db.ts` en los módulos que aún no se han
  migrado a Prisma.

El cliente tipado no modifica las tablas. Prisma Migrate aplica el historial de `prisma/migrations` a la base configurada.

## Qué representa el esquema

| Modelo Prisma | Tabla PostgreSQL | Uso en NOVA |
| --- | --- | --- |
| `Product` | `products` | Prendas del catálogo |
| `Variant` | `variants` | Tallas y existencias |
| `Image` | `images` | Fotos de una prenda |
| `ImageBlob` | `image_blobs` | Bytes WebP de una foto (`bytea`) |
| `User`, `Session` | `users`, `sessions` | Administración |
| `LoginAttempt` | `login_attempts` | Límite de intentos de acceso |

Los límites SQL existentes, como los valores permitidos para `collection`,
permanecen en `db/migrations/001_initial.sql`. Prisma los documenta
indirectamente, pero no los sustituye. Cada imagen usa `sample_url` (ejemplos
locales) o una fila en `image_blobs` (fotos subidas desde el panel).

## Generar Prisma Client

Desde la raíz del repositorio:

```powershell
npm run prisma:generate
```

Para validar el esquema sin generar código usa `npx prisma validate`.

## Migraciones: transición en curso

El proyecto tiene un sistema de migraciones SQL anterior en `db/migrations/` y se está preparando su transición a Prisma Migrate. No ejecutéis comandos de migración sobre una base existente sin revisar el entorno, su historial y el [procedimiento de transición](../docs/PEDIDOS-PRISMA-PASO-A-PASO.md#6-cómo-trabajar-en-adelante). Mezclar ambos sistemas sin preparar el baseline puede desalinear el historial.

## Migración gradual

Migra repositorios uno a uno, conservando la interfaz del servicio. No mezcles
Prisma y `pg` dentro de una misma transacción: cada caso de uso debe elegir un
solo mecanismo de acceso a datos hasta que la migración esté completa.
