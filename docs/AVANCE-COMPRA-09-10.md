# Compra: retos 08, 09 y 10

## 08 · Importes

`calculateCart` recibe la selección y productos obtenidos por el servidor. Comprueba tallas y stock, agrupa líneas repetidas y calcula con el precio del producto. Las pruebas incluyen precios manipulados, productos ocultos y cantidades incorrectas.

## 09 · Dirección

En el carrito, «Calcular envío» solicita contacto y dirección. `previewOrder` valida los campos en el servidor y comprueba la tarifa por país y código postal. El formulario muestra los errores; los datos no se guardan ni se registran. Este cálculo **no crea un pedido ni reserva stock**.

## 10 · Tarifas

El administrador puede crear, editar, aprobar y eliminar tarifas en `/admin/envios`. Cada regla contiene una zona, país de dos letras, prefijos postales opcionales y precio en céntimos. Un prefijo vacío cubre todo el país. Para evitar cobrar un importe equivocado, una dirección sin tarifa aprobada o con varias coincidentes no obtiene precio.

Las tarifas reales las debe acordar el cliente. El cálculo por peso no está implementado. Cuando se implemente la compra real, el servicio deberá repetir las comprobaciones y guardar una copia de la zona y el precio en el pedido; todavía no hay pago ni reserva conectados.

## Cuenta de comprador

Better Auth gestiona el registro, inicio de sesión, confirmación de correo y recuperación de contraseña. Sus tablas y cookies son independientes de las del administrador. `/cuenta` busca pedidos por el identificador de la sesión, nunca por el correo introducido en pantalla. El proceso futuro de creación de pedidos debe asociar la cuenta autenticada: todavía no lo hace.

Para activar las cuentas, configurar `BETTER_AUTH_URL`, un `BETTER_AUTH_SECRET` privado, `RESEND_API_KEY` y `EMAIL_FROM` con un remitente verificado. Se ha preparado Resend como proveedor; falta contratarlo o configurarlo con el cliente. Sin las cuatro variables, el acceso devuelve 503. No se han creado cuentas externas ni enviado mensajes reales. El límite de intentos usa la base de datos; antes de producción hay que revisar cómo identifica las IP el proxy del despliegue.

## Migraciones y pruebas

Las tres migraciones se generaron con `prisma migrate dev` en PostgreSQL aislado: tarifas, cuentas y límite de intentos. En desarrollo, revisad el historial antes de ejecutar `pnpm exec prisma migrate dev`; en un despliegue se aplica con `pnpm exec prisma migrate deploy`. Prisma 7 necesita `pnpm exec prisma generate` para regenerar el cliente.

`pnpm test` ejecuta las pruebas unitarias. Las pruebas de integración requieren `NOVA_TEST_DATABASE_URL` apuntando a una base de pruebas y `NODE_OPTIONS=--conditions=react-server`: comprueban la transacción de pedidos, la verificación y recuperación de cuentas y el cálculo de una tarifa aprobada.
