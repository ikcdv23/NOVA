# Verificación de esta entrega · reto 26

[← MVP](README.md)

Comprobaciones locales con PostgreSQL aislado. No se hicieron cobros, despliegues ni migraciones de producción.

- TypeScript y compilación de Next.js.
- Registro, correo verificado, recuperación, revocación de sesión y límite de intentos.
- Última unidad concurrente, rechazo/reintento, confirmación duplicada y caducidad.
- Histórico del pedido tras cambiar catálogo y tarifa.
- Segunda mano oculta y rechazo de un carrito con productos no admitidos.
- Fallo de correo recuperable sin perder el pedido.
- Registro repetido de reembolso y reposición sin duplicar stock.
- Playwright: compra simulada completa, aislamiento entre compradores, preparación y seguimiento.
- Playwright: carrito persistente, menú móvil, CRUD de imágenes, sesiones y acciones sin permiso.

Las imágenes usan un stub S3 y los correos un buzón local. La pasarela es un simulador exclusivo de desarrollo: estas pruebas no certifican los proveedores reales.

## Revisión visual

Se conserva la marca en blanco y negro y DM Sans. La guía de diseño propuso **Achromatic ledger**, semilla `732157240`, por sus importes alineados y controles sobrios. La firma de estas pantallas son las líneas por talla y el seguimiento, sin métricas inventadas.

La pregunta del comprador es “¿en qué estado está mi pedido?”. La del dueño es “¿qué tengo que preparar o enviar?”. Se revisaron capturas a 1440, 768 y 390 px y se corrigió el desbordamiento de la navegación admin.

El inspector se ejecutó sobre copias estáticas del DOM de prueba con estilos incluidos, para comprobar pantallas autenticadas sin exponer sesiones. No sustituye a Playwright. Resultado: cero fallos; aviso por título de 36 px en escritorio, conservado para identificar claramente el pedido y coherente con la tipografía de la tienda. En móvil se reduce a 24 px.

Las capturas y resultados completos se guardan en `.qa/` y no se suben a Git. Las fixtures tienen nombres y precios de prueba; no son catálogo comercial.
