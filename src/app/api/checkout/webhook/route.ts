import Stripe from 'stripe';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  // El secreto de firma identifica este destino; es diferente de la clave de API.
  if (!secretKey || !webhookSecret) {
    return NextResponse.json({ error: 'Falta configurar el webhook de Stripe.' }, { status: 503 });
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'Falta la firma.' }, { status: 400 });

  const stripe = new Stripe(secretKey);
  let event: Stripe.Event;
  try {
    // Stripe verifica la firma sobre el cuerpo original, antes de convertirlo a JSON.
    const body = await request.text();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: 'Firma del webhook no válida.' }, { status: 400 });
  }

  // Este evento aún no actualiza pedidos: pedimos a Stripe que lo reintente.
  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    console.error('Pago recibido; la confirmación de pedidos todavía no está conectada.');
    return NextResponse.json({ error: 'Procesamiento del pedido pendiente.' }, { status: 503 });
  }

  return NextResponse.json({ mensaje: 'Webhook recibido' });
}
