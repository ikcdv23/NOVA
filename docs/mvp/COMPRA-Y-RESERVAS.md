# Compra y reservas · retos 09–14, 19–23 y 31

[← MVP](README.md) · [Pruebas](PRUEBAS-Y-MIGRACIONES.md)

## Recorrido implementado

1. El carrito guarda identificador, talla y cantidad en el navegador. Todavía no reserva nada.
2. Al calcular, el servidor consulta productos y tarifas aprobadas. Un destino sin tarifa o con reglas ambiguas no puede continuar.
3. Al continuar, vuelve a comprobar precio y disponibilidad. Si cambia el total, exige calcularlo de nuevo.
4. Guarda pedido, líneas y reservas en una transacción. Las líneas conservan nombre, talla, cantidad y precio. También quedan guardados la zona y el importe del envío.
5. Reserva durante **30 minutos**. Una clave de petición evita pedidos duplicados. Se permite un pedido pendiente por comprador para evitar reservas accidentales repetidas.
6. En desarrollo, el simulador permite probar aprobación, rechazo y cancelación. **No cobra dinero ni funciona en producción.**
7. La aprobación descuenta unidades una sola vez y registra un correo pendiente. El comprador consulta el resultado en Mis pedidos.
8. El admin pasa a preparación y registra transportista, número y enlace HTTPS. Puede enviar un correo de seguimiento marcando la casilla.

## Stock y fallos

El stock del producto representa unidades sin vender. La disponibilidad pública resta las reservas activas.

| Situación                               | Resultado                                               |
| --------------------------------------- | ------------------------------------------------------- |
| Dos compradores quieren la última talla | Los bloqueos de PostgreSQL dejan reservar solo a uno    |
| Pago rechazado                          | Conserva la reserva y su fecha original para reintentar |
| Reserva caducada o cancelada            | Se libera; no se descuenta stock                        |
| Confirmación repetida                   | No descuenta ni crea otro aviso                         |
| Fallo de correo                         | Pedido intacto; aviso recuperable desde Admin           |
| Edición o borrado con reserva activa    | Se rechaza para proteger las unidades reservadas        |

El barrido de caducidad se ejecuta al consultar catálogo/cuenta o crear un pedido de prueba. **No es una tarea programada de producción.** La liberación y los pagos tardíos reales requieren conocer cómo la pasarela confirma el cierre de un intento; siguen pendientes del reto 15.

Código: [checkout](../../src/modules/orders/service/checkout-service.ts), [acciones protegidas](../../src/modules/orders/actions/checkout-actions.ts), [avisos](../../src/modules/orders/service/notification-service.ts).

Los avisos usan una clave de idempotencia al llamar a Resend. Esto reduce duplicados; no garantiza entrega exactamente una vez ante cualquier fallo externo o reintento muy tardío.

## Devoluciones manuales · reto 24

El panel no ejecuta reembolsos bancarios. El dueño los realiza en la pasarela, comprueba el importe total y registra su referencia en NOVA. Solo entonces podrá reponer las unidades, tras recibir y revisar las prendas. Ambas operaciones admiten reintentos sin repetir la reposición. Los reembolsos parciales quedan pendientes de acordar.

Código: [registro y reposición](../../src/modules/orders/service/refund-service.ts).
