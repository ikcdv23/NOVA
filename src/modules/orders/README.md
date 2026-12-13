# Pedidos: punto de partida

La estructura que estamos construyendo es:

```text
orders/
├── service/
│   └── checkout-service.ts        ← plantilla y flujo anterior
├── repository/
│   └── order-repository.ts        ← acceso a pedidos en la base de datos
└── status.ts                      ← textos visibles de los estados
```

La API de checkout recibirá la petición del botón y llamará al servicio. El servicio preparará la compra y usará el repositorio para guardar el pedido. La API del webhook recibirá el aviso de Stripe y llamará a la función que confirme el pago.

## Qué está preparado

- `checkout-service.ts` contiene al principio las plantillas `startCheckout` y `confirmPaidOrder`. Lanzan un error intencionadamente: todavía no hacen ninguna compra.
- `order-repository.ts` ya contiene funciones para guardar y consultar pedidos; conviene revisarlas al implementar el servicio.
- `status.ts` conserva los estados actuales. Todavía no se han reducido a los del MVP.

## Qué queda pendiente

El botón y las acciones del simulador se han retirado. En `checkout-service.ts` aún queda la lógica anterior, que utilizan las pruebas y funciones compartidas con el catálogo y las devoluciones. Hay que sustituir esas dependencias al construir el flujo de Stripe antes de retirarla.

La API de checkout actual continúa usando su implementación de prueba y no llama todavía a la plantilla. El webhook verifica la firma, pero aún no confirma pedidos. No se debe aceptar dinero real hasta completar y probar el flujo de pedidos, pagos y reservas.

Para empezar, abre `service/checkout-service.ts` y trabaja en `startCheckout`. Antes de guardar una reserva habrá que acordar cómo se libera cuando la sesión de Stripe caduca o se cancela.
