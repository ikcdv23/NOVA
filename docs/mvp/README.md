# MVP de D Bamba · diciembre 2026

[← Documentación](../README.md)

Objetivo: abrir antes del **18 de diciembre**, tras comprobar una compra real. Esta rama añade un recorrido de prueba; **todavía no permite cobrar en producción**.

## Leer en este orden

Si necesitas poner en marcha la rama, sigue primero [Arranque local paso a paso](../ARRANQUE-LOCAL.md). El entorno de QA aislado y sus pruebas automatizadas se explican en la guía de pruebas del punto 3.

1. [Catálogo y cuentas](CATALOGO-Y-CUENTAS.md): qué ha cambiado y dónde verlo.
2. [Compra y reservas](COMPRA-Y-RESERVAS.md): qué ocurre al pulsar cada botón.
3. [Pruebas y migraciones](PRUEBAS-Y-MIGRACIONES.md): cómo arrancarlo sin tocar producción.
4. [Verificación](VERIFICACION.md): pruebas y sus límites.
5. [Pendientes del lanzamiento](PENDIENTES.md): decisiones y servicios externos.

## Relación con Syncro

| Retos                | Implementación en esta entrega                                              |
| -------------------- | --------------------------------------------------------------------------- |
| Catálogo MVP         | Hombre, mujer, mixto/unisex, calzado y segunda mano configurable            |
| Cuenta del comprador | Registro, confirmación, acceso y recuperación; permisos separados del admin |
| 04–08                | Ampliación del modelo y corrección de la conversión de estados              |
| 09–11, 28            | Dirección, tarifa aprobada y pedido con importes calculados en servidor     |
| 12–14, 31            | Reserva por talla, concurrencia, caducidad y protección de edición          |
| 19–22                | Historial privado, lista admin, preparación y seguimiento                   |
| 23                   | Confirmación y seguimiento por correo; reintentos desde el panel            |
| 26                   | Pruebas contra PostgreSQL y recorrido en navegador                          |
| 15–18                | Pendiente la pasarela real y sus confirmaciones; solo hay simulador local   |
| 24–25, 27            | Pendiente la validación operativa, legal y del despliegue                   |

**Rama:** `feature/mvp-d-bamba`. Parte de `feature/checkout` (PR #13 pendiente) e incorpora `dev`. La PR #14 de Kodi (fotos en PostgreSQL) sigue independiente. Que el código esté aquí no significa que esté integrado en `dev` ni desplegado. Syncro debe permanecer en revisión o en progreso hasta comprobarlo.
