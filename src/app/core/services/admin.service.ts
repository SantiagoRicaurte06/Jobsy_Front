import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { environment } from '../../../environments/environment';
import { Product, Category, Order, Report, ReportMessage, ReportStatus, CambioReporte, Paginated, Seguimiento } from '../models';
import { MOCK_PRODUCTS, mockResponse } from '../../mocks';

/** KPIs del dashboard de administracion. Definiciones: MID_JOBSY docs/indicadores.md (MID#88). */
export interface AdminStats {
  ventasMes: number;
  pedidosMes: number;
  /** Empleados + empleadores activos; sin administradores. */
  usuariosActivos: number;
  empleados: number;
  empleadores: number;
  /** Media de reseñas de productos; sin sentido si resenasProductos es 0. */
  calificacionPromedio: number;
  resenasProductos: number;
  ingresosHoy: number;
  pedidosHoy: number;
  stockCritico: number;
}

export interface SalesPoint {
  mes: string;
  ventas: number;
}

export type PeriodoAnaliticas = '7d' | '30d' | '12m';

/** Admin > Analiticas de un periodo, calculado por el MID en hora de Colombia. */
export interface Analiticas {
  periodo: PeriodoAnaliticas;
  /** variacion: % contra el periodo anterior (puntos si unidad es '%'); null sin base. */
  /** sinDatos: tasa sin denominador; descripcion: cómo se calcula (MID#89). */
  metricas: { clave: string; etiqueta: string; valor: number; unidad?: string; variacion: number | null; sinDatos?: boolean; descripcion?: string }[];
  usuariosNuevos: { etiqueta: string; valor: number }[];
  contrataciones: { etiqueta: string; valor: number }[];
  ciudades: { nombre: string; usuarios: number; porcentaje: number }[] | null;
  topEmpleados: { nombre: string; servicios: number; calificacion: number; zona?: string }[] | null;
}

export interface RefundResult {
  pedidoId: string;
  pagoId?: string;
  monto: number;
  estado: string;
  mensaje: string;
  stockRepuesto: boolean;
}

/**
 * Alta y edicion de producto.
 *
 * El SKU no viaja: la tabla no tiene esa columna y el servidor lo deriva del
 * id. En la edicion solo se mandan los campos que cambian.
 */
export interface ProductPayload {
  nombre?: string;
  categoria?: string;
  descripcion?: string;
  precio?: number;
  stock?: number;
  estado?: string;
}

/**
 * Tienda_APi / Soporte_API — panel de administracion.
 *
 * Las rutas /admin exigen rol de administrador en el servidor: el guard del
 * frontend lee el rol de localStorage y es manipulable.
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private api = inject(ApiService);
  private path = environment.endpoints.tienda;
  private soporte = environment.endpoints.soporte;

  // ---- Indicadores ----

  stats(): Observable<AdminStats> {
    if (environment.useMocks) {
      return mockResponse<AdminStats>({
        ventasMes: 4200000, pedidosMes: 147, usuariosActivos: 312, empleados: 240, empleadores: 72,
        calificacionPromedio: 4.6, resenasProductos: 38, ingresosHoy: 1440000, pedidosHoy: 23,
        stockCritico: 4,
      });
    }
    return this.api.get<AdminStats>(`${this.path}/admin/estadisticas`);
  }

  salesByMonth(ano = new Date().getFullYear()): Observable<SalesPoint[]> {
    if (environment.useMocks) {
      return mockResponse<SalesPoint[]>([
        { mes: 'Ene', ventas: 1800000 }, { mes: 'Feb', ventas: 2400000 },
        { mes: 'Mar', ventas: 3100000 }, { mes: 'Abr', ventas: 2200000 },
        { mes: 'May', ventas: 4200000 }, { mes: 'Jun', ventas: 2900000 },
        { mes: 'Jul', ventas: 0 }, { mes: 'Ago', ventas: 0 },
      ]);
    }
    return this.api.get<SalesPoint[]>(`${this.path}/admin/ventas`, { ano });
  }

  analiticas(periodo: PeriodoAnaliticas): Observable<Analiticas> {
    if (environment.useMocks) {
      return mockResponse<Analiticas>({ periodo, metricas: [], usuariosNuevos: [], contrataciones: [], ciudades: [], topEmpleados: [] });
    }
    return this.api.get<Analiticas>(`${this.path}/admin/analiticas`, { periodo });
  }

  topProducts(limit = 4): Observable<Product[]> {
    if (environment.useMocks) return mockResponse(MOCK_PRODUCTS.slice(0, limit));
    return this.api.get<Product[]>(`${this.path}/admin/productos-top`, { limit });
  }

  recentOrders(limit = 4): Observable<Order[]> {
    if (environment.useMocks) return mockResponse<Order[]>([]);
    return this.api.get<Order[]>(`${this.path}/admin/pedidos-recientes`, { limit });
  }

  /**
   * Devuelve el dinero de un pedido cobrado (pagado, enviado o entregado) y
   * repone su stock. El servidor rechaza los que no estan cobrados.
   */
  /** Aprueba (reembolsa) o rechaza la devolucion solicitada de un pedido. */
  resolveReturn(id: string, aprobar: boolean, motivo: string): Observable<RefundResult> {
    return this.api.post<RefundResult>(`${this.path}/admin/pedidos/${id}/devolucion`, { aprobar, motivo });
  }

  refundOrder(id: string, motivo: string): Observable<RefundResult> {
    if (environment.useMocks) {
      return mockResponse({ pedidoId: id, monto: 0, estado: 'reembolsado', mensaje: 'Reembolso simulado.', stockRepuesto: true });
    }
    return this.api.post<RefundResult>(`${this.path}/admin/pedidos/${id}/reembolsar`, { motivo });
  }

  /** Mueve un pedido por el ciclo de envio; el servidor valida la transicion. */
  /** Pedidos con filtros y paginación (MID#84). */
  orders(f: { estado?: string; desde?: string; hasta?: string; q?: string; page?: number; pageSize?: number }): Observable<Paginated<Order>> {
    if (environment.useMocks) return mockResponse<Paginated<Order>>({ items: [], page: 1, pageSize: 20, total: 0, totalPages: 0, hasMore: false });
    return this.api.get<Paginated<Order>>(`${this.path}/admin/pedidos`, f);
  }

  /** Al pasar a «enviado» exige transportadora y guía (MID#84). */
  setOrderStatus(id: string, estado: 'procesando' | 'enviado' | 'entregado', seguimiento?: Partial<Seguimiento>): Observable<Order> {
    if (environment.useMocks) return mockResponse({ id, estado } as Order);
    return this.api.put<Order>(`${this.path}/admin/pedidos/${id}/estado`, { estado, ...seguimiento });
  }

  // ---- Catalogo ----

  /** Incluye los productos en borrador, que la tienda publica no muestra. */
  products(): Observable<Product[]> {
    return this.api.get<Product[]>(`${this.path}/admin/productos`);
  }

  createProduct(data: ProductPayload): Observable<Product> {
    return this.api.post<Product>(`${this.path}/admin/productos`, data);
  }

  updateProduct(id: string, cambios: ProductPayload): Observable<Product> {
    return this.api.put<Product>(`${this.path}/admin/productos/${id}`, cambios);
  }

  /** Sube imágenes al final de la lista del producto (MID#76). */
  subirImagenesProducto(id: string, archivos: File[]): Observable<Product> {
    const form = new FormData();
    for (const a of archivos) form.append('imagenes', a);
    return this.api.post<Product>(`${this.path}/admin/productos/${id}/imagenes`, form);
  }

  /** Lista final: orden, principal (la primera) y las que se quitan. */
  ordenarImagenesProducto(id: string, imagenes: string[]): Observable<Product> {
    return this.api.put<Product>(`${this.path}/admin/productos/${id}/imagenes`, { imagenes });
  }

  deleteProduct(id: string): Observable<void> {
    return this.api.delete<void>(`${this.path}/admin/productos/${id}`);
  }

  /** Suma o resta unidades. El servidor no deja bajar de cero; el motivo queda en la bitacora (Front#103). */
  adjustStock(id: string, delta: number, motivo: string): Observable<Product> {
    return this.api.post<Product>(`${this.path}/admin/productos/${id}/stock`, { delta, motivo });
  }

  createCategory(nombre: string): Observable<Category> {
    return this.api.post<Category>(`${this.path}/admin/categorias`, { nombre });
  }

  renameCategory(id: string, nombre: string): Observable<Category> {
    return this.api.put<Category>(`${this.path}/admin/categorias/${id}`, { nombre });
  }

  /** Con `moverA`, sus productos pasan antes a esa categoría (obligatorio si tiene productos). */
  deleteCategory(id: string, moverA?: string): Observable<void> {
    const q = moverA ? `?moverA=${encodeURIComponent(moverA)}` : '';
    return this.api.delete<void>(`${this.path}/admin/categorias/${id}${q}`);
  }

  // ---- Soporte ----

  /** Reportes de todos los usuarios, no solo los propios. */
  reports(): Observable<Report[]> {
    return this.api.get<Report[]>(`${this.soporte}/admin/reportes`);
  }

  reportMessages(id: string): Observable<ReportMessage[]> {
    return this.api.get<ReportMessage[]>(`${this.soporte}/admin/reportes/${id}/mensajes`);
  }

  replyToReport(id: string, texto: string): Observable<ReportMessage> {
    return this.api.post<ReportMessage>(`${this.soporte}/admin/reportes/${id}/mensajes`, { texto });
  }

  /** Algunos cambios exigen motivo (MID#64); sin el, el MID responde 400 con campo `motivo`. */
  setReportStatus(id: string, estado: ReportStatus, motivo?: string): Observable<Report> {
    return this.api.put<Report>(`${this.soporte}/admin/reportes/${id}/estado`, motivo ? { estado, motivo } : { estado });
  }

  reportHistory(id: string): Observable<CambioReporte[]> {
    return this.api.get<CambioReporte[]>(`${this.soporte}/admin/reportes/${id}/historial`);
  }

  /** Oculta el reporte. El hilo se conserva: es el rastro de la atencion. */
  removeReport(id: string, motivo: string): Observable<void> {
    return this.api.delete<void>(`${this.soporte}/admin/reportes/${id}?motivo=${encodeURIComponent(motivo)}`);
  }
}
