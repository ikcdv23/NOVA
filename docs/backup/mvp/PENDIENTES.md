# Pendientes para abrir la tienda

[← MVP](README.md)

Los indicadores del panel son recordatorios. No sustituyen la configuración y las pruebas reales.

| Pendiente                                                                     | Quién aporta la información       | Qué bloquea                       |
| ----------------------------------------------------------------------------- | --------------------------------- | --------------------------------- |
| Nombre del servicio de cobro del banco, documentación, sandbox y credenciales | Cliente y banco                   | Integración real y retos 15–18    |
| Confirmación al servidor, caducidad, reintentos y pagos tardíos               | Banco y desarrollo                | Stock y pagos reales              |
| Países, territorios, costes y condiciones de transporte                       | Cliente                           | Activar tarifas reales            |
| Cuenta Resend, dominio y remitente verificado                                 | Cliente y desarrollo              | Correo fuera del entorno local    |
| Bucket S3, credenciales y permisos                                            | Titular del servicio y desarrollo | Fotografías reales                |
| Identidad fiscal, impuestos, facturas, devoluciones y privacidad              | Cliente y asesoría                | Textos y operación de lanzamiento |
| Validación de productos, tallas, fotos y existencias                          | Cliente                           | Publicar catálogo definitivo      |
| Despliegue público, copias, restauración y alertas                            | Desarrollo                        | Lanzamiento fiable                |

## Preguntas para el banco

- ¿Cómo se llama exactamente el producto contratado? ¿Sirve para una web propia?
- ¿Hay documentación técnica, soporte y entorno de pruebas?
- ¿Qué claves, dominio, contrato y plazos de alta requiere?
- ¿Cómo confirma un pago al servidor y cómo se verifica esa confirmación?
- ¿Permite consultar/cancelar intentos, fijar caducidad y evitar cobros duplicados?
- ¿Cómo se gestionan rechazos, reembolsos, comisiones y liquidaciones?

Stripe queda como alternativa. No hay una segunda integración en paralelo.

## Operación manual pendiente de acordar

Inicialmente el dueño puede preparar etiquetas en el portal de su transportista y copiar el seguimiento al panel. Los reembolsos se tramitarán en la pasarela y deberán conciliarse con NOVA; el panel ya permite registrar el reembolso total y reponer una vez recibidas las prendas. Falta validar el procedimiento con el cliente y la pasarela real. No reponer stock sin comprobar que la prenda ha vuelto y evitar la reposición repetida.

No se envía WhatsApp a compradores. El aviso automático al dueño sigue separado en los retos 29–30, pendiente de proveedor, coste y aprobación.

## Calendario objetivo

- **1–7 diciembre:** revisar e integrar esta base, cerrar datos del banco y servicios.
- **8–11 diciembre:** integrar una sola pasarela y probar confirmaciones, caducidad y devoluciones.
- **12–15 diciembre:** pruebas completas en staging, catálogo y textos aprobados.
- **16–17 diciembre:** ensayo con el dueño y activación solo si pasan los controles.

El alta bancaria y las respuestas del cliente pueden impedir este calendario. Una tienda sin cobro real comprobado no se considerará terminada.

## PR y ramas pendientes

- **#10:** transición a Prisma Migrate → `dev`.
- **#13:** cuentas y tarifas de `feature/checkout` → `dev`; sigue en borrador.
- **#14 (Kodi):** fotos en PostgreSQL → `feature/prisma-migrate`. No se ha mezclado en esta entrega. Si se acepta, revisar los cambios comunes del esquema y del borrado de productos; eliminará la necesidad de S3.
- **Esta entrega:** `feature/mvp-d-bamba`, basada en `feature/checkout` e incorporando el estado de `dev`. No cambia las ramas anteriores.

Revisar el orden de integración antes de fusionar. Las pruebas S3 documentadas describen el almacenamiento actual de esta rama, no una decisión de descartar la PR #14.
