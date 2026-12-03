/** Umbrales de stock: los mismos en Inventario, Productos y el tablero. */
export const STOCK_CRITICO = 2;
export const STOCK_BAJO = 10;

export type NivelStock = 'critico' | 'bajo' | 'ok';

export function nivelStock(stock: number): NivelStock {
  if (stock <= STOCK_CRITICO) return 'critico';
  if (stock <= STOCK_BAJO) return 'bajo';
  return 'ok';
}
