import Stripe from 'stripe';
import { NextResponse } from 'next/server';
import { customerAuthConfigured, getCustomerAuth } from '@/modules/customer/auth';
import { cartSchema, calculateCart } from '@/modules/cart/logic';
import { findPublishedProducts } from '@/modules/catalog/repository/catalog-repository';
import { startOrder } from '@/modules/orders/service/order-service';

/*
Para simular un pago aprobado, introduce en la página de Stripe:
- Número: 4242 4242 4242 4242
- Caducidad: cualquier fecha futura, por ejemplo 12/34.
- CVC: cualquier número de tres cifras, por ejemplo 123.
- Nombre y demás datos: puedes poner datos inventados.
*/

// Endpoint API para lanzar checkout de Stripe
export async function POST(request: Request) {
  // ====== Comprobación la configuración. =====

  // Esta ruta solo funciona con Stripe de prueba.
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const testKey = secretKey?.startsWith('sk_test_') || secretKey?.startsWith('rk_test_');
  if (process.env.NODE_ENV === 'production' || !secretKey || !testKey) {
    return NextResponse.json({ error: 'El pago de prueba no está configurado.' }, { status: 503 });
  }

  if (!customerAuthConfigured()) {
    return NextResponse.json(
      { error: 'El acceso a clientes no está disponible.' },
      { status: 503 },
    );
  }

  // 2. auth.ts obtiene la sesión del comprador a partir de la petición del navegador.
  const session = await getCustomerAuth().api.getSession({ headers: request.headers });

  if (!session?.user.emailVerified) {
    return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  }
  // =================================

  // 3. purchase-summary.tsx envía el carrito en el cuerpo de la petición.
  // Solo recibimos identificadores, tallas y cantidades; los precios se consultan después.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'No se ha podido leer la selección.' }, { status: 400 });
  }
  // cartSchema, definido en modules/cart/logic.ts, comprueba la forma de cada artículo.
  const items = cartSchema.safeParse(
    typeof body === 'object' && body !== null && 'items' in body ? body.items : undefined,
  );
  
  if (!items.success || items.data.length === 0) {
    return NextResponse.json({ error: 'Revisa las prendas seleccionadas.' }, { status: 400 });
  }

  try {
    // 4. El repositorio consulta las prendas publicadas en la base de datos.
    // calculateCart cruza esos datos con el carrito y comprueba precio y stock.
    const cart = calculateCart(items.data, await findPublishedProducts());
    // Sumamos las unidades de todas las tallas para calcular el envío.
    const quantity = cart.lines.reduce((total, line) => total + line.quantity, 0);
    const stripe = new Stripe(secretKey);
    const origin = process.env.BETTER_AUTH_URL;

    if (!origin) throw new Error('Falta configurar la URL de la tienda.');

    // 5. Convertimos cada línea del carrito al formato que espera Stripe.
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = cart.lines.map((line) => ({
      price_data: {
        currency: 'eur',
        product_data: { name: `${line.name} · Talla ${line.size}` },
        unit_amount: line.priceCents,
      },
      quantity: line.quantity,
    }));
    if (quantity < 4) {
      // Para menos de cuatro prendas añadimos 3,99 €; desde cuatro el envío es gratis.
      lineItems.push({
        price_data: { currency: 'eur', product_data: { name: 'Envío a España' }, unit_amount: 399 },
        quantity: 1,
      });
    }

    //Pagina de
    // Llegar a success_url no confirma el pedido: falta implementar el webhook.
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      customer_email: session.user.email, // Usamos el correo de la sesión verificada para rellenarlo en Stripe.
      success_url: new URL('/compra/confirmacion', origin).toString(),
      cancel_url: new URL('/compra', origin).toString(),
    });

    // Devolvemos la URL a handlePay, en purchase-summary.tsx, para abrir Stripe.
    if (!checkoutSession.url) throw new Error('Stripe no ha devuelto una URL de pago.');

    startOrder(session.user.id, session.user.addressId, cart.lines.map((line) => ({
        productId: line.productId,
        size: line.size,
        quantity: line.quantity,
      })));

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    // La terminal conserva el detalle; el navegador recibe un mensaje general.
    console.error('Error al preparar el checkout de prueba:', error);
    return NextResponse.json(
      {
        error:
          'No se ha podido preparar el pago de prueba. Revisa la selección e inténtalo de nuevo.',
      },
      { status: 500 },
    );
  }
}
