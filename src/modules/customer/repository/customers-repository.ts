import 'server-only';

import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma-client/client';

export async function getCustomer(customerId: string, tx: Prisma.TransactionClient = prisma) {
  return tx.customer.findUnique({ where: { id: customerId } });
}

export async function getCustomerAddress(
  customerId: string,
  addressId: string,
  tx: Prisma.TransactionClient = prisma,
) {
  return tx.customerAddress.findFirst({
    where: { id: addressId, customerId },
  });
}

export async function listCustomerAddresses(customerId: string) {
  return await prisma.customerAddress.findMany({
    where: { customerId },
    orderBy: { createdAt: 'desc' },
  });
}

export function createCustomerAddress(data: Prisma.CustomerAddressUncheckedCreateInput) {
  return prisma.customerAddress.create({ data });
}

export function deleteCustomerAddress(customerId: string, addressId: string) {
  // Solo se puede borrar una dirección que pertenezca al cliente de la sesión.
  return prisma.customerAddress.deleteMany({ where: { id: addressId, customerId } });
}
