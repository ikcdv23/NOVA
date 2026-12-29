---
name: orders-payments
description: Trabaja en pedidos, checkout, Stripe, reservas y stock de NOVA. Úsala al cambiar o revisar sus estados, efectos o recuperación de fallos.
---

# Pedidos y pagos

Sigue la entrada real hasta el efecto: `src/app/api/checkout/` y `src/app/compra/confirmacion/page.tsx`, `src/modules/orders/service/stripe-checkout.ts`, `order-payment-service.ts` y `repository/order-repository.ts`. Revisa `order-service.ts`, `status.ts`, el esquema y los consumidores afectados. `src/modules/orders/README.md` orienta el recorrido, pero contrasta sus afirmaciones con el código.

- Distingue pedido, estado de pago, sesión del proveedor, reserva y stock por variante. Comprueba qué estados se aceptan antes y después de cada transición.
- En webhook y consulta al proveedor, sigue validación de firma, identidad de sesión, modo, importe y moneda. Comprueba qué sucede si el aviso llega tarde, se repite, falla o compite con otra operación.
- Revisa bloqueo, transacción, reservas activas y descuento de stock conjuntamente. Un fallo parcial no debe confirmar una venta incompleta; los reintentos no deben descontar dos veces.
- No supongas que la pasarela, el envío de correos o los reembolsos reales están habilitados por existir código. Comprueba configuración y contrato sin revelar secretos.
- Usa `tests/mvp.integration.test.ts` y las pruebas pertinentes como evidencia; distingue simulación local de pruebas con el proveedor real. Añade regresiones cuando un fallo de pagos o concurrencia lo justifique.

Para explicaciones didácticas, presenta el flujo de llamadas, el papel de cada función y un ejemplo con estados antes y después. Indica qué parte has verificado y qué queda pendiente.
