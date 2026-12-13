import type Stripe from 'stripe';
import { applySession, paymentConfig } from '@/modules/orders/service/stripe-checkout';

export async function POST(request: Request) {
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
    // Stripe firma los bytes originales. Convertirlos antes a JSON invalidaría la comprobación.
    event = config.stripe.webhooks.constructEvent(await request.text(), signature, config.secret);
    if (event.livemode !== config.live) throw new Error('Entorno incorrecto');
  } catch {
    return new Response('Firma o entorno incorrectos', { status: 400 });
  }
  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
      case 'checkout.session.expired':
        await applySession(event.data.object);
        break;
      case 'checkout.session.async_payment_failed':
        await applySession(event.data.object, 'FAILED');
        break;
    }
  } catch (error) {
    console.error(
      'Webhook pendiente de reintento',
      event.id,
      error instanceof Error ? error.message : 'Error',
    );
    return new Response('Reintentar', { status: 503 });
  }
  return Response.json({ received: true });
}
