/** Tienda_APi — pedidos y pagos */

/**
 * Metodos que acepta la plataforma.
 *
 * Son los nombres de tienda.metodo_pago, que es contra lo que el servidor los
 * resuelve. Antes la lista incluia 'billetera', que no existe alli: pagar con
 * billetera fallaba siempre con "Ese metodo de pago no esta disponible". Las
 * billeteras son nequi y daviplata, cada una por su nombre.
 */
/** nequi y daviplata se retiraron (Jobsy_Front#91); quedan solo para mostrar pedidos historicos. */
export type PaymentMethod = 'pse' | 'tarjeta' | 'nequi' | 'daviplata' | 'saldo_jobsy';

export type OrderStatus =
  | 'pendiente'
  | 'pagado'
  | 'procesando'
  | 'enviado'
  | 'entregado'
  | 'cancelado'
  | 'reembolsado'
  /** Retracto pedido por el comprador; lo resuelve la tienda (MID#55). */
  | 'devolucion_solicitada';

/** Etiqueta legible de cada estado, igual en todas las vistas (MID#84). */
export const ESTADO_PEDIDO: Record<OrderStatus, string> = {
  pendiente: 'Pago pendiente',
  pagado: 'Pagado',
  procesando: 'Preparando',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
  devolucion_solicitada: 'Devolución solicitada',
};

/** Con quién va el pedido y cuándo salió y llegó (MID#84). */
export interface Seguimiento {
  transportadora: string;
  numeroGuia: string;
  urlRastreo?: string;
  enviadoEn?: string;
  entregadoEn?: string;
}

export interface OrderItem {
  productId: string;
  nombre: string;
  cantidad: number;
  precio: number;
}

export interface Order {
  id: string;
  numero: string;
  items: OrderItem[];
  total: number;
  estado: OrderStatus;
  metodoPago: PaymentMethod | '';
  fecha: string;

  // Desglose y resultado del cobro. Los manda el servidor al pagar; el
  // historial no los trae.
  subtotal?: number;
  descuento?: number;
  envio?: number;
  pagoId?: string;
  estadoPago?: string;
  /** PSE saca al usuario del sitio: si viene, hay que seguirla. */
  urlRedireccion?: string;
  /** A quien y a donde se lleva; los pedidos antiguos no lo tienen. */
  entrega?: DeliveryInfo;
  /** Existe desde que el pedido sale. */
  seguimiento?: Seguimiento;
}

/** Datos para entregar un pedido de la tienda. */
export interface DeliveryInfo {
  nombre: string;
  telefono: string;
  direccion: string;
  /** Apartamento, torre, casa o interior. */
  detalle?: string;
  barrio?: string;
  ciudad: string;
  /** Indicaciones para quien entrega: porteria, horario, referencias. */
  notas?: string;
}

/** Cupon ya resuelto para un subtotal concreto. */
export interface Coupon {
  id: string;
  codigo: string;
  descuento: number;
  porcentaje?: number;
}
