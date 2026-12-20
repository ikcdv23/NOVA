import 'server-only';
import Stripe from 'stripe';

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
