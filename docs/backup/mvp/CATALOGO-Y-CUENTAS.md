# Catálogo y cuentas

[← MVP](README.md) · [Siguiente: compra](COMPRA-Y-RESERVAS.md)

## Catálogo MVP

El producto tiene tres datos distintos:

- **Destinatario:** hombre, mujer o mixto/unisex. Un producto mixto aparece también al filtrar hombre o mujer.
- **Categoría:** incluye calzado. Cada producto guarda sus propias tallas: `S`, `M`, `EU 39`… No comparte una lista obligatoria de tallas con otros productos.
- **Estado de venta:** nuevo, segunda mano o pendiente de clasificar. Es independiente del estilo vintage y de la descripción de conservación.

Los productos anteriores quedan pendientes de clasificar. El administrador debe revisarlos en su ficha antes de que aparezcan. No se deduce su estado a partir de “vintage”.

En **Admin → Configuración**, la segunda mano empieza desactivada. El servidor aplica la regla al catálogo, fichas, cálculo y creación de pedidos. Un carrito antiguo no evita esta comprobación. Desactivar la opción conserva los datos y los pedidos existentes.

Código: [tipos](../../src/modules/catalog/types.ts), [consulta pública](../../src/modules/catalog/repository/catalog-repository.ts), [formulario admin](../../src/components/admin/product-form.tsx).

## Cuenta del comprador

Better Auth gestiona las contraseñas y sesiones en tablas `Customer*`. Las cuentas administrativas siguen separadas.

El comprador se registra, confirma su correo y entra. Puede recuperar la contraseña y consultar solo sus pedidos. El servidor toma `customerId` y correo de la sesión; no acepta un propietario indicado por el navegador.

Sin configuración de correo y acceso, el enlace Cuenta se oculta. Un fallo técnico al solicitar un enlace se muestra como fallo, sin afirmar que se ha enviado.

Código: [autenticación](../../src/modules/customer/auth.ts), [sesión](../../src/modules/customer/session.ts), [formulario](../../src/components/auth/customer-form.tsx).

Referencia: [Better Auth: correo y contraseña](https://better-auth.com/docs/authentication/email-password).
