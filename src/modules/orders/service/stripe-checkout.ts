import 'server-only';
import Stripe from 'stripe';
import { z } from 'zod';
import type { CartItem } from '@/modules/cart/logic';
import * as orders from '../repository/order-repository';
import { OrderInputError, startOrder } from './order-service';
import { applyPaymentUpdate, closeOrderWithoutSession } from './order-payment-service';
import { paymentConfig } from '../stripe-client';

/*
* Conceptos para aprender
*/
// Session: Es un objeto que representa el flujo de pago alojado en Stripe. Contiene información sobre los artículos, el importe, el estado del pago y URLs de éxito/cancelación.
// dicho en cristiano: esion es la pasarela de stripe en curso, cuando se pague o cancele se termina.

// Stripe Checkout es un flujo de pago alojado en Stripe. El navegador del comprador abre una página de Stripe con los artículos y el importe a pagar. Stripe devuelve al comprador a la tienda cuando finaliza el pago o lo cancela.

// Stripe Webhooks: Es un mecanismo que permite a Stripe notificar a la 
// tienda sobre eventos relacionados con los pagos. Cuando ocurre un 
// evento, Stripe envía una solicitud HTTP a una URL de webhook 
// configurada en la tienda. La tienda recibe esta solicitud y puede 
// procesar la información del evento para actualizar el estado del 
// pedido o realizar otras acciones necesarias.


type Order = Awaited<ReturnType<typeof startOrder>>;
const detailPath = (orderId: string) => '/cuenta/pedidos/' + orderId;

// Stripe recibe una copia del pedido ya reservado, con importes en céntimos.
function sessionParams(order: Order, origin: string): Stripe.Checkout.SessionCreateParams {
  // Convertimos cada línea del pedido al formato que espera Stripe.
  const lines: Stripe.Checkout.SessionCreateParams.LineItem[] = order.items.map((item) => ({
    price_data: {
      currency: 'eur',
      unit_amount: item.unitPriceCents,
      product_data: { name: item.productName + ' · ' + item.size },
    },
    quantity: item.quantity,
  }));
  if (order.shippingCents)
    lines.push({
      price_data: {
        currency: 'eur',
        unit_amount: order.shippingCents,
        product_data: { name: 'Envío a España' },
      },
      quantity: 1,
    });
  return {
    mode: 'payment',
    allowed_payment_method_types: ['card'],
    line_items: lines,
    customer_email: order.email, // Correo de la cuenta verificada, guardado al crear el pedido.
    // Referencia que Stripe devuelve en el evento para localizar el mismo pedido.
    client_reference_id: order.id,
    metadata: { application: 'nova', orderId: order.id },
    expires_at: Math.floor(order.expiresAt!.getTime() / 1000),
    // Stripe devuelve aquí al comprador. El estado que verá procede del pedido guardado.
    success_url: origin + '/compra/confirmacion?pedido=' + order.id,
    cancel_url: origin + detailPath(order.id),
  };
}

export async function beginCheckout(
  customerId: string,
  addressId: string,
  items: CartItem[],
  attemptId: string,
) {
  const { stripe, origin } = paymentConfig(); // stripe: Stripe significa el cliente de Stripe, origin: string significa la URL base de la tienda, como https://dbamba.app
  // order-service.ts calcula el importe y guarda el pedido con sus reservas por talla.
  
  const order = await startOrder(customerId, addressId, items, attemptId);
  // startOrder es el servicio que crea el pedido, reserva las unidades y 
  // devuelve el pedido con su estado inicial. Si algo falla, lanza un error.
  
 if (order.status !== 'PENDING') return { url: detailPath(order.id) };
  return openSession(order, stripe, origin); // vuelve la URL de Stripe o la URL del pedido si ya no se puede pagar.
}

export async function openSession(order: Order, stripe: Stripe, origin: string) {
  
  let session; // se consulta la sesion de stripe. 
  // Si no existe permite reintentar la creacion de la sesion de stripe
  
  if (order.stripeSessionId) { // comprueba sesion
    session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  } else {
    if (!order.expiresAt || order.expiresAt <= new Date()) {
      await orders.expireReservations();
      return { url: detailPath(order.id) };
      // Si el pedido ya expiró, no se puede abrir una sesión de pago. 
      // El detalle mostrará que el pedido está cerrado.
    }

    try {
      session = await stripe.checkout.sessions.create(sessionParams(order, origin), {
        idempotencyKey: order.id,
      });
    } catch (error) {
      // Una petición inválida no abrió Checkout. Un timeout deja el intento disponible para reintentar.
      if (error instanceof Stripe.errors.StripeInvalidRequestError)
        await closeOrderWithoutSession(order.id, 'FAILED');
      throw error;
    }

    // El navegador solo recibe la URL después de persistir la vinculación con Stripe.
    const linked = await orders.linkSession(order.id, session.id);
    if (!linked.count) return { url: detailPath(order.id) };
  }
  if (session.status === 'open' && session.url) return { url: session.url };
  await applyCheckoutSession(session);
  // 
  return { url: detailPath(order.id) };
}

// Traducimos la sesión para que order-payment-service.ts pueda decidir qué cambios guardar.
export async function applyCheckoutSession(
  session: Stripe.Checkout.Session,
  reason?: 'FAILED' | 'CANCELED',
) {
  if (session.metadata?.application !== 'nova') return;
  const orderId = session.client_reference_id;
  if (!orderId || !z.uuid().safeParse(orderId).success || orderId !== session.metadata.orderId)
    throw new Error('Referencia de pedido inválida.');

  // Checkout puede completarse mientras el pago aún se está procesando.
  const paymentCompleted = session.status === 'complete' && session.payment_status === 'paid';
  
  // Actualizamos el pedido con la información de Stripe. 
  // El estado final del pago lo decide order-payment-service.ts.
  await applyPaymentUpdate(
    {
      orderId,
      sessionId: session.id,
      sessionExpired: session.status === 'expired',
      paymentCompleted,
      paymentUnpaid: session.payment_status === 'unpaid',
      isPayment: session.mode === 'payment',
      currency: session.currency,
      totalCents: session.amount_total,
    },
    reason,
  );
}

// Cancela el pedido pendiente y cierra la sesión de Stripe si existe.
//  Si no hay sesión, solo cierra el pedido.
export async function cancelOrder(id: string, customerId?: string) {
  // Con una sesión abierta, primero pedimos a Stripe que la cierre para poder liberar las tallas.
  const order = customerId
    ? await orders.customerOrder(customerId, id)
    : await orders.findOrder(id);
  if (!order) throw new OrderInputError('Pedido no encontrado.');
  if (order.status !== 'PENDING') throw new OrderInputError('Este pedido ya está cerrado.');
  if (!order.stripeSessionId && (await closeOrderWithoutSession(id, 'CANCELED'))) return;
  const latest = await orders.findOrder(id);
  if (!latest?.stripeSessionId) return;
  const { stripe } = paymentConfig();
  let session = await stripe.checkout.sessions.retrieve(latest.stripeSessionId);
  if (session.status === 'open') session = await stripe.checkout.sessions.expire(session.id);
  await applyCheckoutSession(session, 'CANCELED');
}

// retorna la URL de la sesión de pago si el pedido está pendiente y tiene una sesión abierta, 
// o undefined si ya no se puede pagar.
export async function resumeOrder(customerId: string, id: string) {
  const order = await orders.customerOrder(customerId, id);
  if (!order || !order.checkoutKey || order.status !== 'PENDING')
    throw new OrderInputError('El pedido ya no admite pagos.');
  const { stripe, origin } = paymentConfig();
  return openSession(order, stripe, origin);
}

// Comprueba el estado del pago de un pedido pendiente. 
// Si la sesión de Stripe ya no está abierta, actualiza 
// el estado del pedido según la información de Stripe.
export async function checkOrderPayment(customerId: string, id: string) {
  const order = await orders.customerOrder(customerId, id);
  if (!order?.stripeSessionId)
    throw new OrderInputError('El pedido aún no tiene una sesión de pago.');
  if (order.status !== 'PENDING') return;

  // Consultar desde el detalle usa la sesión vinculada y las mismas comprobaciones del webhook.
  const { stripe } = paymentConfig();
  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  await applyCheckoutSession(session);
}
