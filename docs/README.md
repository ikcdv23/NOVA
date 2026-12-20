## 1. El mapa de NOVA

NOVA reúne la tienda, el panel de administración y el backend en una misma aplicación. Al navegar por el proyecto, estas carpetas responden a preguntas distintas:

| Carpeta | Pregunta que responde | Ejemplo de NOVA |
|---|---|---|
| `src/app/` | ¿Qué ocurre al abrir una URL o enviarle una petición? | `/catalogo`, `/compra`, `/cuenta`, `/admin`, `/api/checkout`. |
| `src/components/` | ¿Qué ve el usuario y con qué interactúa? | La ficha de una prenda, el selector de tallas, el formulario de dirección y el botón de pago. |
| `src/modules/` | ¿Cómo funciona cada parte de la tienda? | `catalog` conoce las prendas, `cart` la selección, `customer` los compradores y `orders` los pedidos. |
| `src/lib/` | ¿Cómo se conecta el código con la infraestructura compartida? | `prisma.ts` crea el cliente de Prisma. `db.ts` también permite acceder a PostgreSQL mediante SQL. |
| `prisma/` | ¿Qué datos puede guardar NOVA y cómo ha cambiado su estructura? | `schema.prisma` define los modelos. `migrations/` contiene los cambios que se aplican a la base. |
| `src/config/`, `src/styles/`, `public/` | ¿Dónde están los datos de marca, los estilos y los recursos estáticos? | Nombre y contacto de D Bamba, formato de euros, estilos de la tienda e imágenes públicas. |
| `tests/`, `scripts/` | ¿Cómo compruebo comportamientos o hago tareas de mantenimiento? | Pruebas de compra, creación del administrador, datos de prueba y limpieza de imágenes. |

Para orientarte en `app`, fíjate en tres nombres. **`page.tsx`** construye una pantalla. **`layout.tsx`** envuelve varias pantallas con elementos compartidos. **`route.ts`** atiende una petición HTTP. Por eso `app/compra/page.tsx` muestra el resumen y `app/api/checkout/route.ts` recibe los datos del botón. [Página de compra](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/compra/page.tsx>) · [Ruta de checkout](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/api/checkout/route.ts>)

## 2. La arquitectura que tú has elegido

El ejemplo más corto para aprender **Action → Service → Repository** es **guardar una dirección**. Te recomiendo abrir estos tres archivos en pestañas contiguas y seguir el mismo `customerId`:

| Capa | Qué hace al guardar una dirección |
|---|---|
| **Action** | `saveAddress` recibe los campos del formulario. Obtiene el cliente de su sesión, comprueba los datos con Zod y llama a `addDeliveryAddress`. Al terminar, devuelve la dirección al resumen para que quede seleccionada. [address-actions.ts](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/customer/actions/address-actions.ts:19>) |
| **Service** | `addDeliveryAddress` aplica una decisión de la tienda: las direcciones admitidas para esta compra son de España. Añade `country: 'ES'` y pide al repositorio que la guarde. [address-service.ts](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/customer/service/address-service.ts:9>) |
| **Repository** | `createCustomerAddress` ejecuta la escritura con Prisma. Para borrar, el repositorio busca por **dirección y cliente** a la vez. Así, conocer el identificador de una dirección ajena no permite borrarla. [customers-repository.ts](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/customer/repository/customers-repository.ts:27>) |

Esto también aclara tu duda sobre la API. **Una Server Action y una ruta HTTP son dos puertas de entrada a la capa de servicio.** El formulario de dirección usa una Server Action. El botón de pago envía un `POST` a una ruta HTTP. Stripe también necesita una ruta HTTP para avisar desde fuera de NOVA. Intercalar otra Action entre `/api/checkout` y el servicio añadiría un salto sin darle una responsabilidad nueva.

## 3. Primera vuelta por la tienda: leer una prenda

Cuando alguien abre `/catalogo?size=M`, el recorrido es corto:

1. La **página** lee `size=M` de la URL y pide los productos al servicio.
2. **`getPublicProducts`** reúne los productos visibles y aplica los filtros. En el modo de demostración de desarrollo puede utilizar prendas de ejemplo.
3. **`findPublishedProducts`** consulta las prendas publicadas, sus tallas, sus imágenes y las reservas activas. Calcula la disponibilidad que verá el cliente.
4. La página recibe los productos y dibuja una **`ProductCard`** por cada uno. Al abrir una ficha, `/producto/[slug]` identifica la prenda mediante el nombre legible de su URL.

Aquí ya puedes localizar fallos. Si una talla M muestra menos unidades de las que ves en inventario, mira las reservas activas. Si las unidades son correctas pero la prenda desaparece al filtrar, sigue `filterProducts`. Si aparece la prenda correcta con un texto equivocado, empieza por el componente que dibuja la tarjeta. [Página del catálogo](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/catalogo/page.tsx>) · [Servicio de catálogo](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/catalog/service/catalog-service.ts>) · [Repositorio](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/catalog/repository/catalog-repository.ts:52>) · [Filtros](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/catalog/filter.ts>)

## 4. Segunda vuelta: de la talla elegida al pedido

### A. Qué guarda el carrito y qué hace `useCart()`

Imagina que eliges **dos camisas de la talla M**. La ficha llama a `add`. El carrito guarda tres datos: `productId`, `size` y `quantity`. El `CartProvider` mantiene esa selección en React y la conserva en `localStorage` para recuperarla al recargar la página. El *layout* envuelve la tienda con ese proveedor, de modo que la ficha, la cabecera y el resumen pueden leer la misma selección. [Ficha de producto](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/components/catalog/product-detail.tsx>) · [Layout de la tienda](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/layout.tsx>) · [CartProvider](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/cart/provider.tsx:28>)

Ahora vuelve a tu línea:

```tsx
const { items, ready } = useCart();
```

- **`useCart()`** lee el valor que comparte `CartProvider`.
- **`items`** es la selección de este navegador: en el ejemplo, la referencia a la camisa, talla M, cantidad 2.
- **`ready`** indica que el proveedor ya ha intentado recuperar el carrito guardado. El resumen espera para evitar mostrar «Tu selección está vacía» durante la carga.

**¿De dónde salen entonces el nombre, la foto y el precio?** De otra entrada del componente. La página `/compra` obtiene `products` y las direcciones en el servidor y se los pasa a `PurchaseSummary` como propiedades. El componente cruza `items` con `products` mediante `productId`. En esa pantalla estás viendo juntos **lo que eligió el navegador** y **lo que publicó la tienda**. [Línea de `useCart`](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/components/cart/purchase-summary.tsx:31>) · [Página que entrega los productos y direcciones](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/compra/page.tsx>)

### B. Qué ocurre al pulsar «Continuar al pago»

Los datos recorren estos cinco puntos:

| Paso | Archivo y responsabilidad |
|---|---|
| **1. El navegador prepara la petición** | `handlePay` envía `items`, `addressId` y `attemptId`. Este último identifica el intento para poder recuperarlo si la conexión se corta. [purchase-summary.tsx](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/components/cart/purchase-summary.tsx:85>) |
| **2. La ruta comprueba quién compra** | `POST /api/checkout` obtiene la identidad de la sesión verificada, valida el cuerpo y llama a `beginCheckout`. El cliente elige una dirección. El servidor comprueba después que le pertenece. [route.ts](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/api/checkout/route.ts>) |
| **3. NOVA guarda el pedido pendiente** | `startOrder` comprueba comprador y dirección, bloquea las prendas mientras comprueba su disponibilidad, calcula el importe y guarda pedido, líneas y reservas juntos. Si reconoce el mismo intento y la misma selección, recupera el pedido anterior. [order-service.ts](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/orders/service/order-service.ts:26>) |
| **4. NOVA abre el pago** | `stripe-checkout.ts` transforma las líneas **ya guardadas** al formato de Stripe. Crea o recupera la sesión, vincula su identificador al pedido y devuelve la URL que abrirá el navegador. [stripe-checkout.ts](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/orders/service/stripe-checkout.ts:76>) |
| **5. NOVA recibe el resultado** | Stripe llama a `/api/checkout/webhook`. La ruta comprueba la firma y pasa la sesión a `applySession`. El servicio verifica pedido, importe, moneda y estado. Cuando el pago está confirmado, descuenta las tallas y guarda el pago en la misma transacción. [Webhook](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/api/checkout/webhook/route.ts>) · [applySession](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/orders/service/stripe-checkout.ts:129>) |

El significado de **reservar** se ve mejor con números. Supón que había cinco camisas M y ningún otro comprador:

| Momento | Stock físico registrado | Reservadas activas | Disponibles en catálogo |
|---|---:|---:|---:|
| Antes de comprar | 5 | 0 | 5 |
| NOVA guarda tu pedido de dos camisas | 5 | 2 | 3 |
| Stripe confirma el pago | 3 | 0 | 3 |
| Si, en lugar de pagar, caduca la sesión | 5 | 0 | 5 |

Esto explica dos decisiones del código. **La reserva protege la última talla mientras alguien paga.** Y **la transacción evita descontarla dos veces**: se bloquea el pedido, se comprueba que sigue pendiente y se guardan todos los cambios juntos. Si Stripe repite el aviso, el segundo procesamiento encuentra el pedido cerrado. [Operaciones del repositorio de pedidos](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/orders/repository/order-repository.ts>)

### C. Qué pasa cuando vuelve el comprador

Stripe puede avisar a NOVA aunque el cliente cierre la pestaña. La vuelta del navegador a `/compra/confirmacion` sirve para llevar al comprador al detalle de su pedido. Por su parte, el proveedor del carrito consulta `/api/pedidos/[id]` y, al ver el pago confirmado, resta las unidades compradas. Así conserva otras prendas que el cliente haya añadido después. [Página de regreso](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/compra/confirmacion/page.tsx>) · [Consulta del carrito](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/cart/provider.tsx:56>) · [Estado del pedido propio](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/api/pedidos/[id]/route.ts>)

## 5. Cómo leer la base de datos

Abre `schema.prisma` pensando en la misma camisa. Hay cuatro conceptos que conviene distinguir:

| Modelo | Qué representa |
|---|---|
| `Product` y `Variant` | La camisa del catálogo y cada talla con su stock. |
| `Customer` y `CustomerAddress` | La cuenta del comprador y sus direcciones guardadas. Una cuenta puede tener varias. |
| `Order` y `OrderItem` | La compra y cada línea comprada. La línea conserva nombre, talla, cantidad y precio unitario de aquel momento. Cambiar mañana el precio del catálogo conserva el historial del pedido. |
| `Reservation` | Las unidades de un producto y talla apartadas para un pedido. Su estado permite saber si siguen reservadas, se consumieron o se liberaron. |

Aquí encaja otra línea que te generó dudas: **`items: { create: [...] }`**. El servicio ha preparado una lista. Dentro de `order.create`, Prisma necesita saber qué operación aplicar a esa relación. `create` indica que, al insertar el pedido, también debe insertar sus filas `OrderItem` y asociarlas con él. Y cuando ves **`tx`** en varios repositorios, significa que esas operaciones participan en la misma transacción. [Modelos de compra](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/prisma/schema.prisma:193>) · [Código que prepara las líneas](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/orders/service/order-service.ts>)

## 6. El resto de módulos y las particularidades de NOVA

| Módulo | Qué encontrarás |
|---|---|
| `customer` y `auth` | Hay dos accesos. `customer` gestiona al comprador mediante Better Auth y contiene sus direcciones. `auth` gestiona las sesiones del administrador. Cuando veas `requireCustomer()` o `requireAdmin()`, ya sabes a qué persona protege esa operación. |
| `admin` | Alta, edición y publicación de prendas. Es un buen segundo ejemplo de reglas de negocio: antes de publicar, el servicio comprueba cuestiones como la disponibilidad de una foto. [Servicio de administración](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/admin/service/admin-service.ts>) |
| `media` | Prepara fotografías, guarda sus referencias y obtiene enlaces temporales para acceder a las imágenes almacenadas en S3 compatible. La ruta `/media/[id]` pide el enlace al servicio. [Ruta de imágenes](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/app/media/[id]/route.ts>) |
| `shipping` y `settings` | `shipping` contiene tarifas configurables y el cálculo de presupuestos por destino. **El Checkout actual usa `shippingForSpain`**, con 3,99 € por debajo de cuatro unidades y envío gratis desde cuatro. Si el cliente cambia esa regla, empieza ahí. `settings` controla opciones como la visibilidad de segunda mano. [Regla de envío de Checkout](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/cart/logic.ts:18>) |
| `email` y notificaciones | `email` contiene el transporte que utiliza, por ejemplo, la verificación de cuenta. `orders/service/notification-service.ts` tiene una función de notificación de pedidos todavía vacía. El webhook sí confirma el pago aunque esa función esté pendiente. [Servicio de notificaciones](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/orders/service/notification-service.ts>) |

**Una precisión importante para leer con criterio:** el patrón por capas que has pedido es la dirección del proyecto. Todavía encontrarás excepciones. Por ejemplo, `shipping/service.ts` consulta Prisma directamente y `settings/actions.ts` escribe la configuración desde la acción. En cambio, el flujo de direcciones ya separa explícitamente las tres responsabilidades. Si mañana añades una operación de cliente, el flujo de direcciones es la referencia más clara para copiar. [Servicio de tarifas](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/shipping/service.ts>) · [Acción de configuración](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/settings/actions.ts>)

## 7. Una primera tarea para comprobar que tienes el control

Imagina que D Bamba te dice: **«A partir de mañana, el envío es gratis desde tres prendas»**. Sin tocar aún el código, deberías poder contestar:

1. **¿Dónde cambia la regla?** En `shippingForSpain`, dentro de `cart/logic.ts`.
2. **¿Quién usa el resultado?** El resumen para mostrarlo y `startOrder` para guardar el importe efectivo.
3. **¿Qué recibe Stripe?** El envío guardado en el pedido. La integración con Stripe no necesita conocer el umbral de tres prendas.
4. **¿Qué más revisarías?** El texto visible que anuncia «a partir de cuatro prendas» y una prueba con dos unidades y otra con tres. Buscar las referencias de `shippingForSpain` encuentra los consumidores del cálculo. Buscar `cuatro` encuentra el texto comercial. [Regla](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/modules/cart/logic.ts:18>) · [Resumen](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/src/components/cart/purchase-summary.tsx>) · [Prueba del recorrido de compra](<C:/Users/alcat/Desktop/Proyectos DEV/NOVA/tests/mvp.integration.test.ts>)

Para tu primera lectura en el editor, **empieza por `saveAddress`** y recorre sus tres archivos. Después vuelve a `handlePay`, entra en `beginCheckout` y detente en `startOrder`. En ese punto ya puedes explicar **quién compra, qué ha elegido, cuánto cuesta, qué se ha guardado y cuántas unidades quedan disponibles**. El webhook se entiende mucho mejor después, porque ya conoces exactamente el pedido que tiene que confirmar.