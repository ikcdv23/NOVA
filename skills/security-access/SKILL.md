---
name: security-access
description: Revisa seguridad de NOVA al cambiar sesiones, permisos, pedidos privados, credenciales, subidas o datos sensibles.
---

# Seguridad y acceso

Sigue cada entrada afectada desde la petición hasta los datos. Comprueba identidad, permiso de la operación y propiedad del recurso; un botón oculto o un layout privado no protege una action o endpoint llamado directamente. Consulta `src/modules/auth/session.ts` y `src/modules/customer/session.ts` según el actor, y verifica sus garantías reales.

Para pedidos, direcciones y medios, comprueba que los identificadores y las relaciones pertenecen al actor autorizado. Mantén validaciones en servidor y evita devolver datos adicionales en respuestas y errores. Selecciona pruebas de acceso ajeno, usuario sin sesión y entradas inválidas cuando sean relevantes.

Las variables privadas pueden filtrarse desde componentes de servidor si se renderizan o se pasan al cliente. No imprimas secretos ni datos sensibles en HTML, respuestas, logs o commits; `server-only` no protege lo que se renderiza. Si se expone una credencial, informa del alcance conocido y de la necesidad de rotarla; no reproduzcas su valor.

Para pagos y webhooks revisa además `orders-payments`. Para datos y migraciones, `prisma-data`. No afirmes que una protección está verificada sin evidencia.
