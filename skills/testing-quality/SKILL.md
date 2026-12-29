---
name: testing-quality
description: Elige y ejecuta verificaciones de NOVA según el cambio, con especial atención a pagos, permisos y datos.
---

# Pruebas y evidencia

Elige la prueba más directa para el riesgo: funciones puras para cálculos, integración con PostgreSQL para transacciones y concurrencia, y navegador para interacción visible. Evita tests que solo repiten la implementación. Para una regresión de pagos o seguridad, incluye el caso que la reproduce y sus reintentos o efectos relevantes.

Desde la raíz, `npm run typecheck`, `npm test` y `npm run build` son comandos disponibles; `npm run test:e2e` ejecuta Playwright. Consulta `package.json` antes de asumir otros comandos. CI en `.github/workflows/pull-request-only.yml` ejecuta `npm ci`, typecheck y `npm test` en PRs.

Los tests de integración revisados dependen de `NOVA_TEST_DATABASE_URL` y se omiten cuando falta. Comprueba las condiciones de cada archivo y `NODE_OPTIONS=--conditions=react-server` cuando corresponda. Lee `scripts/qa-database.ts` y las instrucciones de pruebas antes de preparar PostgreSQL de QA. Identifica la base y su contenido antes de migrar o ejecutar fixtures; no la borres ni reinicies por defecto.

Informa qué pasó, qué se omitió y qué falta. Una prueba simulada o un check de tipos no prueban una integración real ni la apariencia visual. Amplía pruebas cuando un fallo o incertidumbre lo justifique.
