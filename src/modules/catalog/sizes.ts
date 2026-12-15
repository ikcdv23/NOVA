import type { categories } from './types';

const letters = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];
const trousers = [...letters, ...Array.from({ length: 41 }, (_, index) => String(24 + index))];
const shoes = Array.from({ length: 43 }, (_, index) => String(30 + index / 2));

// El formulario y la validación del servidor comparten las mismas tallas europeas.
const sizes: Record<(typeof categories)[number], string[]> = {
  Chaquetas: letters,
  Camisas: letters,
  Punto: letters,
  Denim: trousers,
  Pantalones: trousers,
  Calzado: shoes,
  Accesorios: ['Única'],
};

export function sizesFor(category: string): string[] {
  return Object.hasOwn(sizes, category) ? sizes[category as keyof typeof sizes] : [];
}

// Las fichas anteriores pueden guardar «EU 39» como clave de stock.
export function sizeValue(category: string, size: string) {
  return category === 'Calzado' ? size.replace(/^EU /, '').replace(',', '.') : size;
}
