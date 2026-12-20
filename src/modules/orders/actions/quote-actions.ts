import 'server-only';
import { prisma } from '@/lib/prisma';
import { isDemo } from '@/lib/db';
import { findPublishedProducts } from '@/modules/catalog/repository/catalog-repository';
import { calculateCart, cartSchema } from '@/modules/cart/logic';
import { calculateShipping } from '@/modules/shipping/rates';
import { validateCheckoutDetails } from '../checkout-validation';

export async function previewOrder(input: unknown, items: unknown) {
  // ShippingPreview usaba esta acción para solicitar un presupuesto al servidor.
  if (isDemo()) return { error: 'El cálculo de envíos no está disponible en modo demo.' };
  const cart = cartSchema.safeParse(items);
  if (!cart.success) return { error: 'Revisa las prendas y cantidades.' };
  try {
    // Consultamos tarifas aprobadas; no aceptamos un precio de envío desde el navegador.
    const rates = await prisma.shippingRate.findMany({ where: { approved: true } });
    const details = validateCheckoutDetails(input, [...new Set(rates.map((r) => r.country))]);
    if (!details.success) return { fieldErrors: details.error.flatten().fieldErrors };
    const shipping = calculateShipping(details.data, rates);
    if (!shipping) return { error: 'No hay una tarifa de envío disponible para esta dirección.' };
    // logic.ts calcula los productos con precios y stock obtenidos de la base de datos.
    const calculated = calculateCart(cart.data, await findPublishedProducts());
    return {
      quote: {
        subtotalCents: calculated.total,
        shippingCents: shipping.priceCents,
        zone: shipping.zone,
        totalCents: calculated.total + shipping.priceCents,
      },
    };
  } catch {
    return {
      error: 'No se ha podido calcular el importe. Comprueba la selección e inténtalo de nuevo.',
    };
  }
}
