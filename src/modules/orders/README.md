# Compra de NOVA

El resumen envía el identificador de la dirección, las prendas con su talla y cantidad y un identificador de intento. La identidad del comprador procede de su sesión verificada.

1. `POST /api/checkout` valida la petición. `order-service.ts` usa los repositorios para comprobar la dirección española y el stock, y guarda el pedido, sus precios y sus reservas en una transacción. El envío cuesta 3,99 € hasta tres unidades y es gratis desde cuatro.
2. `stripe-checkout.ts` construye la sesión desde el pedido guardado. Conserva su identificador de Stripe antes de devolver la URL. Un reintento de la misma selección reutiliza el pedido y la clave de idempotencia. Una pérdida de conexión conserva la reserva.
3. Stripe llama directamente a `POST /api/checkout/webhook`. La ruta verifica la firma sobre el cuerpo original. El servicio bloquea el pedido y comprueba la referencia, la sesión, la moneda, el importe y el estado del pago. La confirmación guarda el pago y descuenta las tallas juntas. Repetir el evento devuelve éxito sin volver a descontar unidades.
4. La sesión dura una hora. Un rechazo de tarjeta permite reintentar en la misma sesión. Salir de Checkout conduce a Mis pedidos. Ahí se puede reanudar o cancelar el pago. La cancelación cierra primero la sesión abierta. El aviso de expiración libera las unidades. Si hay una discrepancia de importe se conserva la reserva para revisión.
5. Cada comprador puede consultar sus pedidos. El panel permite consultar pedidos y cancelar los pendientes. La baja es lógica para conservar el historial. El seguimiento del paquete queda pendiente. El navegador consulta el pedido autenticado y retira del carrito las unidades pagadas.

## Dónde seguir el código

| Si necesitas entender                               | Abre                                                                                                                                                                                                                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Qué manda la pantalla de compra y quién puede pagar | [El resumen de compra](../../components/cart/purchase-summary.tsx) y [POST /api/checkout](../../app/api/checkout/route.ts).                                                                                                                                          |
| Cómo se calcula el precio y se reserva el stock     | [order-service.ts](service/order-service.ts) crea el pedido pendiente y guarda las unidades por talla.                                                                                                                                                               |
| Cómo se configura Stripe y se abre una sesión       | [stripe-client.ts](stripe-client.ts) valida el entorno. [stripe-checkout.ts](service/stripe-checkout.ts) abre, consulta o cancela sesiones y traduce sus datos.                                                                                                      |
| Qué ocurre al volver de Stripe o recibir un aviso   | [La página de retorno](../../app/compra/confirmacion/page.tsx) consulta Stripe para el pedido del comprador. [El webhook](../../app/api/checkout/webhook/route.ts) verifica la firma del aviso. Ambos llegan a `applyCheckoutSession` desde el servicio de checkout. |
| Dónde cambia el pedido y se descuenta el stock      | [order-payment-service.ts](service/order-payment-service.ts) decide la transición. [order-repository.ts](repository/order-repository.ts) ejecuta las escrituras dentro de la transacción.                                                                            |
| Qué hace el botón del pedido                        | [order-payment-form.tsx](../../components/orders/order-payment-form.tsx) envía la operación. [order-payment-actions.ts](actions/order-payment-actions.ts) verifica permisos y llama al servicio.                                                                     |

## Configuración

Para probar un pago aprobado en el Checkout de prueba, usa la tarjeta `4242 4242 4242 4242`, una fecha futura y un CVC de tres cifras. Introduce datos ficticios del comprador.

- En desarrollo, Checkout puede abrirse con `STRIPE_MODE=test`, la clave de prueba y `BETTER_AUTH_URL`. Para confirmar mediante webhook, configura también `STRIPE_WEBHOOK_SECRET`. En producción se requieren `STRIPE_MODE=live`, las claves reales de API y firma y el origen HTTPS de la tienda.
- Registrar el destino `/api/checkout/webhook` para `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded` y `checkout.session.async_payment_failed`. El secreto `whsec_…` pertenece a ese destino. Si se usa Stripe CLI en local, se usa el secreto que imprime el listener.
- Aplicar la migración `20261213000000_order_stripe_session` antes de servir esta versión. Los pedidos anteriores admiten una sesión nula.
- Si una entrega falla, Stripe recibe un error y puede reintentar. También se puede reenviar el evento desde Stripe. Reabrir un intento vinculado consulta a Stripe y reconcilia el estado usando el mismo servicio.
- Las pruebas de integración usan `NOVA_TEST_DATABASE_URL` con una base aislada migrada y la condición Node `react-server`. El test del webhook firma sus eventos localmente con el SDK. La prueba de navegador que abre Checkout requiere activar `NOVA_STRIPE_E2E=test` y configurar un servidor QA con claves de prueba.
