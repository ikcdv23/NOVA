'use client';
/**
 * Gestiona el carrito y comparte su estado entre los componentes de la aplicación.
 * Permite añadir y quitar prendas, cambiar cantidades y conservar la selección
 * en el navegador cuando se recarga la página.
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { pendingAttempts, attemptId, subtractPurchased } from './checkout-attempt';
import { cartSchema, type CartItem } from './logic';

type CartContextType = {
  // Cada artículo contiene productId, size y quantity; el nombre y el precio se consultan aparte.
  items: CartItem[];
  // Indica que ya se ha intentado recuperar la selección guardada en el navegador.
  ready: boolean;
  add: (id: string, size: string, stock: number) => void;
  update: (id: string, size: string, quantity: number) => void;
  remove: (id: string, size: string) => void;
  notice: string;
};

const CartContext = createContext<CartContextType | null>(null);
// Mantener esta clave permite recuperar carritos guardados antes de cambios de marca.
const storageKey = 'nova-archive-cart-v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');

  // Al abrir la tienda, recuperamos la selección guardada en este navegador.
  useEffect(() => {
    try {
      // logic.ts comprueba la forma de los datos antes de cargarlos en el estado.
      const parsed = cartSchema.safeParse(JSON.parse(localStorage.getItem(storageKey) ?? '[]'));
      if (parsed.success) setItems(parsed.data);
    } catch {}
    // Si no había datos válidos, continuamos con un carrito vacío.
    setReady(true);
  }, []);
  // Guardamos los cambios solo después de cargar el carrito anterior.
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(storageKey, JSON.stringify(items));
      } catch {}
  }, [items, ready]);
  // Un webhook no puede tocar localStorage. Al regresar, consultamos el estado del pedido propio.
  useEffect(() => {
    if (!ready) return;
    let active = true;
    let busy = false;
    async function reconcile() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        for (const key of pendingAttempts()) {
          const id = attemptId(key);
          const response = await fetch('/api/pedidos/' + id, { cache: 'no-store' });
          if (!active || !response.ok) continue;
          const order = await response.json();
          if (!active || !localStorage.getItem(key)) continue;
          if (order.status === 'PAID') {
            localStorage.removeItem(key);
            setItems((current) => subtractPurchased(current, order.items));
            router.refresh();
          } else if (['CANCELED', 'EXPIRED', 'FAILED'].includes(order.status)) {
            localStorage.removeItem(key);
            router.refresh();
          }
        }
      } catch {
        // Si se pierde la respuesta, la siguiente consulta conserva la cesta y vuelve a comprobar.
      } finally {
        busy = false;
      }
    }
    void reconcile();
    const timer = window.setInterval(reconcile, 10000);
    window.addEventListener('focus', reconcile);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', reconcile);
    };
  }, [ready, router]);

  // Los avisos de carrito se ocultan automáticamente.
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(''), 3500);
      return () => clearTimeout(t);
    }
  }, [notice]);

  // Las páginas de producto usan estas funciones para modificar la selección compartida.
  const add = (productId: string, size: string, stock: number) => {
    if (stock < 1) return;
    const existing = items.find((i) => i.productId === productId && i.size === size);
    if (existing && existing.quantity >= Math.min(stock, 99)) {
      setNotice('Ya tienes todas las unidades disponibles de esta talla.');
      return;
    }

    if (!existing && items.length >= 50) {
      setNotice('La selección admite un máximo de 50 prendas.');
      return;
    }

    // Si ya existe la misma prenda y talla, aumentamos su cantidad; si no, añadimos una fila.
    setItems((prev) => {
      const row = prev.find((i) => i.productId === productId && i.size === size);
      return row
        ? prev.map((i) => (i === row ? { ...i, quantity: Math.min(i.quantity + 1, stock, 99) } : i))
        : [...prev, { productId, size, quantity: 1 }];
    });
    setNotice('Prenda añadida a tu selección.');
  };

  // CartPage usa remove y update para cambiar la selección desde el carrito.
  const remove = (id: string, size: string) =>
    setItems((prev) => prev.filter((i) => !(i.productId === id && i.size === size)));

  const update = (id: string, size: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    setItems((prev) =>
      prev.map((i) => (i.productId === id && i.size === size ? { ...i, quantity } : i)),
    );
  };
  // Provider pone estos datos y funciones a disposición de los componentes hijos.
  return (
    <CartContext.Provider value={{ items, ready, add, update, remove, notice }}>
      {children}
      <div className={`toast ${notice ? 'visible' : ''}`} role="status">
        {notice}
      </div>
    </CartContext.Provider>
  );
}

export function useCart() {
  // Los componentes usan este hook para leer o modificar el carrito del provider.
  const context = useContext(CartContext);
  if (!context) throw new Error('CartProvider missing');
  return context;
}
