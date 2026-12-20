const lowStockLimit = 3;

export function lowStockMessage(stock: number) {
  if (stock <= 0 || stock > lowStockLimit) return null;
  return stock === 1 ? 'Queda 1 unidad' : `Quedan ${stock} unidades`;
}
