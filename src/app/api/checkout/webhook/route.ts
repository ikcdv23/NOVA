import type Stripe from 'stripe';
import { applyCheckoutSession } from '@/modules/orders/service/stripe-checkout';
import { paymentConfig } from '@/modules/orders/stripe-client';

export async function POST(request: Request) {
  // Stripe llama a esta ruta desde su servidor. La firma identifica el origen del aviso.
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret?.startsWith('whsec_')) return new Response('Webhook no configurado', { status: 503 });
  let config;
  try {
    config = paymentConfig();
  } catch {
    return new Response('Webhook no configurado', { status: 503 });
  }
  const signature = request.headers.get('stripe-signature');
  if (!signature) return new Response('Falta la firma', { status: 400 });
  let event: Stripe.Event;
  try {
    // Leemos el cuerpo sin convertirlo a JSON para que el SDK compruebe la firma original.
    event = config.stripe.webhooks.constructEvent(await request.text(), signature, secret);
    if (event.livemode !== config.live) throw new Error('Entorno incorrecto');
  } catch {
    return new Response('Firma o entorno incorrectos', { status: 400 });
  }
  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
      case 'checkout.session.expired':
        // stripe-checkout.ts adapta la sesión para que order-payment-service.ts decida el estado.
        await applyCheckoutSession(event.data.object);
        break;
      case 'checkout.session.async_payment_failed':
        await applyCheckoutSession(event.data.object, 'FAILED');
        break;
    }
  } catch (error) {
    // Si la actualización falla, el 503 permite que Stripe vuelva a entregar el aviso.
    console.error(
      'Webhook pendiente de reintento',
      event.id,
      error instanceof Error ? error.message : 'Error',
    );
    return new Response('Reintentar', { status: 503 });
  }
  // El 200 confirma la recepción del evento a Stripe. El estado del pago vive en el pedido.
  return Response.json({ received: true });
}
