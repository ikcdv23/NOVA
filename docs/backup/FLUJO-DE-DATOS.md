# Cómo se mueven los datos en NOVA

Este mapa indica dónde continuar leyendo el código. Los nombres de archivos y funciones se mantienen como están para poder buscarlos en el proyecto.

## Capas

- `src/app`: páginas y rutas HTTP. Reciben una petición y preparan una respuesta.
- `src/components`: partes visibles de la página y acciones del usuario.
- `src/modules`: lógica agrupada por función de la tienda.
- `actions`: funciones del servidor que reciben acciones de la interfaz y comprueban quién las realiza.
- `service`: reglas de negocio, por ejemplo calcular o reservar un pedido.
- `repository`: consultas y escritura de datos. Algunos módulos consultan Prisma directamente.
- `prisma/schema.prisma`: forma de los datos guardados en PostgreSQL.

## Catálogo y carrito

1. Las páginas consultan `catalog/service/catalog-service.ts`, que obtiene las prendas del repositorio o del catálogo de demostración.
2. Al añadir una prenda, `cart/provider.tsx` guarda su identificador, talla y cantidad en el navegador.
3. Los componentes llaman a `useCart()` para compartir esa selección. `ready` indica cuándo se ha leído lo guardado en el navegador.
4. `cart-page.tsx` y `purchase-summary.tsx` combinan la selección con los productos recibidos de sus páginas para mostrar nombres y precios.

## Cuenta y direcciones

1. `app/compra/page.tsx` comprueba la sesión y obtiene los productos y las direcciones del comprador.
2. `purchase-summary.tsx` muestra esos datos y permite seleccionar una dirección.
3. Al guardar una dirección, llama a `customer/address-actions.ts`. La acción comprueba la sesión, valida los campos y guarda la dirección asociada al cliente mediante Prisma.

## Pago y pedidos

El botón del resumen envía los artículos a `app/api/checkout/route.ts`. **La integración de Stripe sigue en construcción**: la ruta actual contiene un precio de ejemplo y aún no prepara un pedido real con el carrito.

Existe también un flujo de simulación anterior: `orders/actions/checkout-actions.ts` llama a `orders/service/checkout-service.ts`, que vuelve a consultar productos y tarifas, valida importes y guarda el pedido con sus reservas. Solo funciona en modo simulación fuera de producción.

Antes de conectar pagos reales, el servidor debe validar la selección y la dirección, calcular los importes, coordinar la reserva con Stripe y confirmar el pago recibido mediante un webhook. El precio mostrado en el navegador no es la fuente del cobro.

## Otros módulos

- `auth`: acceso del administrador; `customer`: acceso y datos de compradores. Son cuentas independientes.
- `admin`: gestión del catálogo desde el panel.
- `shipping`: cálculo de tarifas de envío.
- `orders`: pedidos, reservas, estados, notificaciones y devoluciones.
- `media`: almacenamiento y entrega de imágenes; `email`: envío de mensajes.
