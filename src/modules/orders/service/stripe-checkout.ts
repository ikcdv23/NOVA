import 'server-only';
import Stripe from 'stripe';
import { z } from 'zod';
import type { CartItem } from '@/modules/cart/logic';
import { lockProducts } from '@/modules/catalog/repository/catalog-repository';
import * as orders from '../repository/order-repository';
import { OrderInputError, startOrder } from './order-service';

export class PaymentUnavailable extends Error {}

export function paymentConfig() {
  const key = process.env.STRIPE_SECRET_KEY;
  const baseUrl = process.env.BETTER_AUTH_URL ?? '';
  const origin = URL.canParse(baseUrl) ? new URL(baseUrl) : null;
  const mode =
    process.env.STRIPE_MODE ?? (process.env.NODE_ENV === 'production' ? undefined : 'test');
  const live = mode === 'live';
  if (!origin || !['https:', 'http:'].includes(origin.protocol) || !key) {
    throw new PaymentUnavailable('El pago no está configurado. Inténtalo más tarde.');
  }
  const validKey = live
    ? /^(sk|rk)_live_/.test(key)
    : mode === 'test' && /^(sk|rk)_test_/.test(key);
  const production = process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview';
  if (!validKey || live !== production || (live && origin.protocol !== 'https:')) {
    throw new PaymentUnavailable('La configuración de pago no corresponde a este entorno.');
  }
  // Para aceptar dinero real, la tienda debe poder verificar la confirmación de Stripe.
  if (live && !process.env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_')) {
    throw new PaymentUnavailable('Falta configurar la confirmación de pagos en producción.');
  }
  return {
    stripe: new Stripe(key, { timeout: 10000, maxNetworkRetries: 1 }),
    origin: origin.origin,
    live,
  };
}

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
  const { stripe, origin } = paymentConfig();
  // order-service.ts deja reservadas las tallas antes de enviar el importe a Stripe.
  const order = await startOrder(customerId, addressId, items, attemptId);
  if (order.status !== 'PENDING') return { url: detailPath(order.id) };
  return openSession(order, stripe, origin);
}

export async function openSession(order: Order, stripe: Stripe, origin: string) {
  // La misma clave y los mismos parámetros recuperan una creación cuya respuesta se perdió.
  let session;
  if (order.stripeSessionId) {
    session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  } else {
    if (!order.expiresAt || order.expiresAt <= new Date()) {
      await orders.expireReservations();
      return { url: detailPath(order.id) };
    }
    try {
      session = await stripe.checkout.sessions.create(sessionParams(order, origin), {
        idempotencyKey: order.id,
      });
    } catch (error) {
      // Una petición inválida no abrió Checkout. Un timeout deja el intento disponible para reintentar.
      if (error instanceof Stripe.errors.StripeInvalidRequestError)
        await closeUnlinked(order.id, 'FAILED');
      throw error;
    }
    // El navegador solo recibe la URL después de persistir la vinculación.
    const linked = await orders.linkSession(order.id, session.id);
    if (!linked.count) return { url: detailPath(order.id) };
  }
  if (session.status === 'open' && session.url) return { url: session.url };
  await applySession(session);
  return { url: detailPath(order.id) };
}

async function closeUnlinked(id: string, reason: 'FAILED' | 'CANCELED') {
  return orders.withOrderTransaction(async (tx) => {
    const order = await orders.lockedOrder(id, tx);
    if (!order || order.stripeSessionId || order.status !== 'PENDING') return false;
    await orders.settleReservations(id, 'RELEASED', tx);
    await orders.updatePayment(id, 'CANCELED', reason, tx);
    return true;
  });
}

// El webhook firmado y la consulta de recuperación comparten la misma transición.
export async function applySession(
  session: Stripe.Checkout.Session,
  reason?: 'FAILED' | 'CANCELED',
) {
  if (session.metadata?.application !== 'nova') return;
  const id = session.client_reference_id;
  if (!id || !z.uuid().safeParse(id).success || id !== session.metadata.orderId)
    throw new Error('Referencia de pedido inválida.');
  await orders.withOrderTransaction(async (tx) => {
    const order = await orders.lockedOrder(id, tx);
    if (!order) throw new Error('Pedido no encontrado.');
    // Una sesión huérfana que nunca se entregó puede expirar después de cancelar el pedido.
    if (!order.stripeSessionId && session.status === 'expired') return;
    if (order.stripeSessionId !== session.id) throw new Error('Sesión de pago sin vincular.');
    // lockedOrder bloquea la fila. Si otro aviso ya cerró el pedido, aquí termina el reintento.
    if (order.status !== 'PENDING') return;
    if (
      session.mode !== 'payment' ||
      session.currency?.toUpperCase() !== order.currency ||
      session.amount_total !== order.totalCents
    ) {
      await orders.updatePayment(id, 'PAYMENT_REVIEW', 'REVIEW', tx);
      return;
    }
    if (session.payment_status === 'paid' && session.status === 'complete') {
      const active = order.reservations.filter((row) => row.status === 'ACTIVE');
      if (!active.length || active.length !== order.reservations.length)
        throw new Error('Reserva incompleta.');
      await lockProducts(
        active.map((row) => row.productId),
        tx,
      );
      for (const row of active) {
        const updated = await orders.deductStock(row.productId, row.size, row.quantity, tx);
        if (!updated.count) throw new Error('Inventario insuficiente para confirmar la reserva.');
      }
      await orders.settleReservations(id, 'COMMITTED', tx);
      await orders.updatePayment(id, 'PAID', 'PAID', tx);
    } else if (
      session.payment_status === 'unpaid' &&
      (session.status === 'expired' || reason === 'FAILED')
    ) {
      await orders.settleReservations(id, 'RELEASED', tx);
      await orders.updatePayment(id, reason ? 'CANCELED' : 'EXPIRED', reason ?? 'EXPIRED', tx);
    }
  });
}

export async function cancelOrder(id: string, customerId?: string) {
  // Con una sesión abierta, primero pedimos a Stripe que la cierre para poder liberar las tallas.
  const order = customerId
    ? await orders.customerOrder(customerId, id)
    : await orders.findOrder(id);
  if (!order) throw new OrderInputError('Pedido no encontrado.');
  if (order.status !== 'PENDING') throw new OrderInputError('Este pedido ya está cerrado.');
  if (!order.stripeSessionId && (await closeUnlinked(id, 'CANCELED'))) return;
  const latest = await orders.findOrder(id);
  if (!latest?.stripeSessionId) return;
  const { stripe } = paymentConfig();
  let session = await stripe.checkout.sessions.retrieve(latest.stripeSessionId);
  if (session.status === 'open') session = await stripe.checkout.sessions.expire(session.id);
  await applySession(session, 'CANCELED');
}

export async function resumeOrder(customerId: string, id: string) {
  const order = await orders.customerOrder(customerId, id);
  if (!order || !order.checkoutKey || order.status !== 'PENDING')
    throw new OrderInputError('El pedido ya no admite pagos.');
  const { stripe, origin } = paymentConfig();
  return openSession(order, stripe, origin);
}

export async function checkOrderPayment(customerId: string, id: string) {
  const order = await orders.customerOrder(customerId, id);
  if (!order?.stripeSessionId)
    throw new OrderInputError('El pedido aún no tiene una sesión de pago.');
  if (order.status !== 'PENDING') return;

  // Consultar desde el detalle usa la sesión vinculada y las mismas comprobaciones del webhook.
  const { stripe } = paymentConfig();
  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  await applySession(session);
}
