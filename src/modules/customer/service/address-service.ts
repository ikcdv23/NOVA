import 'server-only';
import type { CustomerAddress } from '@/generated/prisma-client/client';
import { createCustomerAddress, deleteCustomerAddress } from '../repository/customers-repository';

export { listCustomerAddresses } from '../repository/customers-repository';

type AddressForm = Pick<CustomerAddress, 'name' | 'address' | 'city' | 'postalCode'>;

export function addDeliveryAddress(customerId: string, address: AddressForm) {
  // El formulario recoge la dirección. La tienda solo admite entregas en España.
  return createCustomerAddress({ ...address, country: 'ES', customerId });
}

export async function removeDeliveryAddress(customerId: string, addressId: string) {
  const result = await deleteCustomerAddress(customerId, addressId);
  return result.count > 0;
}
