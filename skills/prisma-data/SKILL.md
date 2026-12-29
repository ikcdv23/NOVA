---
name: prisma-data
description: Revisa o modifica datos, Prisma, migraciones y transacciones de NOVA, incluidos pedidos y stock.
---

# Datos y persistencia

Lee `prisma/schema.prisma`, las migraciones relacionadas, `prisma.config.ts`, `src/lib/prisma.ts` y los repositorios y consumidores afectados. Contrasta los datos anteriores con el modelo nuevo y revisa restricciones, borrado, concurrencia y compatibilidad en despliegue.

Reutiliza los repositorios y el cliente compartido cuando respeten el contrato. En operaciones atómicas, comprueba que todas las consultas pertinentes reciben el mismo contexto de transacción. Revisa bloqueos, claves únicas, duplicados y efectos de un fallo parcial según el caso.

Para una migración nueva, revisa el SQL y el impacto sobre datos existentes; no modifiques migraciones ya aplicadas. Identifica la base antes de ejecutar migraciones o seeds. Un servidor local no convierte automáticamente sus datos en desechables. No uses reset ni borres datos para resolver un fallo sin autorización apropiada.

Consulta la documentación de la versión instalada cuando cambies APIs o configuración. Ejecuta las comprobaciones pertinentes sobre una base de pruebas identificada y comunica lo que no se haya verificado.
