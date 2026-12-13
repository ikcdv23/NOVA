import type { CartItem } from './logic';

const prefix = 'nova-checkout:';
export function pendingAttempts() {
  return Object.keys(localStorage).filter((key) => key.startsWith(prefix));
}

export function checkoutAttempt(customerId: string, addressId: string, items: CartItem[]) {
  const selection = JSON.stringify([customerId, addressId, items]);
  const existing = pendingAttempts().find((key) => localStorage.getItem(key) === selection);
  if (existing) return existing.slice(prefix.length);
  const id = crypto.randomUUID();
  localStorage.setItem(prefix + id, selection);
  return id;
}

export function forgetAttempt(id: string) {
  localStorage.removeItem(prefix + id);
}

export function attemptId(key: string) {
  return key.slice(prefix.length);
}

export function subtractPurchased(cart: CartItem[], purchased: CartItem[]) {
  return cart.flatMap((item) => {
    const row = purchased.find(
      (other) => other.productId === item.productId && other.size === item.size,
    );
    const quantity = item.quantity - (row?.quantity ?? 0);
    return quantity > 0 ? [{ ...item, quantity }] : [];
  });
}
