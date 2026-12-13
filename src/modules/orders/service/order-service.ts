import 'server-only';
import { randomUUID } from 'node:crypto';
import {
  getCustomer,
  getCustomerAddress,
} from '@/modules/customer/repository/customers-repository';
import { calculateCart, cartSchema, type CartItem } from '@/modules/cart/logic';
import {
  findPublishedProducts,
  lockProducts,
} from '@/modules/catalog/repository/catalog-repository';
import { z } from 'zod';
import { createOrder, withOrderTransaction } from '../repository/order-repository';

// El catálogo y la cuenta llaman a esta operación antes de mostrar disponibilidad y pedidos.
export { expireReservations } from '../repository/order-repository';

export type StartOrderInput = {
  customerId: string;
  addressId: string;
  items: CartItem[];
};

export async function startOrder(customerId: string, addressId: string, items: CartItem[]) {
  // Comprobamos que el comprador y la dirección son válidos, y que hay artículos en el carrito.
  if (!customerId || !z.uuid().safeParse(addressId).success) {
    throw new Error('Falta una dirección de envío válida.');
  }
  const parsed = cartSchema.safeParse(items);
  if (!parsed.success || parsed.data.length === 0) throw new Error('Revisa tu selección.');

  return withOrderTransaction(async (tx) => {
    // Los repositorios consultan el cliente y su dirección en la misma transacción.
    const customer = await getCustomer(customerId, tx);
    if (!customer?.emailVerified) throw new Error('Confirma tu correo para continuar.');

    const address = await getCustomerAddress(customerId, addressId, tx);
    if (!address || address.country !== 'ES') throw new Error('Dirección de envío no disponible.');

    // Bloqueamos las prendas en orden estable antes de calcular el stock disponible.

    const productIds = parsed.data.map((item) => item.productId);
    await lockProducts(productIds, tx);

    const cart = calculateCart(parsed.data, await findPublishedProducts(tx));
    const quantity = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
    const shippingCents = quantity >= 4 ? 0 : 399;

    // Pedido, líneas y reservas se guardan juntos: si falla algo, se revierte todo.
    return createOrder(
      {
        id: randomUUID(),
        customer: { connect: { id: customerId } },
        email: customer.email,
        shippingName: address.name,
        shippingAddress: {
          address: address.address,
          city: address.city,
          postalCode: address.postalCode,
          country: address.country,
        },
        shippingZone: 'España',
        subtotalCents: cart.total,
        shippingCents,
        totalCents: cart.total + shippingCents,
        items: {
          create: cart.lines.map((line) => ({
            id: randomUUID(),
            product: { connect: { id: line.productId } },
            productName: line.name,
            size: line.size,
            quantity: line.quantity,
            unitPriceCents: line.priceCents,
          })),
        },
        reservations: {
          create: cart.lines.map((line) => ({
            productId: line.productId,
            size: line.size,
            quantity: line.quantity,
          })),
        },
      },
      tx,
    );
  });
}

export async function confirmPaidOrder(_checkoutSessionId: string): Promise<void> {
  // El webhook verificará el pago antes de llamar a esta función.
  // Buscar el pedido y confirmar el stock una sola vez.
  throw new Error('La confirmación de pedidos todavía no está implementada.');
}
