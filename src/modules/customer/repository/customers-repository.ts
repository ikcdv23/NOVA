"use server";

import { prisma } from "@/lib/prisma";

export async function getCustomer(customerId: string) {
  return await prisma.customer.findUnique({ where: { id: customerId } });
}

export async function getCustomerAddress(customerId: string, addressId: string) {
  return await prisma.customerAddress.findFirst({
    where: { id: addressId, customerId },
  });
}

export async function listCustomerAddresses(customerId: string) {
  return await prisma.customerAddress.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
  });
}
