/** Tienda_APi / Catalogo_api */
export type ProductStatus = 'publicado' | 'borrador' | 'destacado' | 'agotado';

export interface Product {
  id: string;
  sku: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  moneda: 'COP';
  stock: number;
  /** Principal: la primera de `imagenes` (MID#76). */
  imagenUrl?: string;
  /** Todas, en orden; la primera es la principal. */
  imagenes?: string[];
  /** Promedio de reseñas activas; sin sentido si totalResenas es 0 (MID#74). */
  calificacion: number;
  totalResenas: number;
  estado: ProductStatus;
}

export interface Category {
  id: string;
  nombre: string;
  slug: string;
  cantidadProductos: number;
}

export interface CartItem {
  product: Product;
  cantidad: number;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  envio: number;
  total: number;
}

/** Reseña de un producto de la tienda, guardada en el MID. */
export interface ProductReview {
  id: string;
  productoId: string;
  autor: string;
  calificacion: number; // 1 a 5
  titulo: string;
  comentario: string;
  fotos?: string[]; // URLs de las fotos
  fecha: string; // ISO
  verificado?: boolean;
}
