import { descargarCsv } from '../../../core/utils/csv';
import { nivelStock } from '../../../core/utils/stock';
import { Component, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AdminService, AdminStats, AdminStore, ReportService } from '../../../core/services';
import { Order, ESTADO_PEDIDO } from '../../../core/models';
import { CopPipe } from '../../../shared/pipes';
import { BarChartComponent, BarDatum } from '../../../shared/components/bar-chart/bar-chart';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import { ConfirmacionComponent } from '../../../shared/components/confirmacion/confirmacion';
import { mensajeDe } from '../../../core/utils/errores';

import { FechaHoraPipe } from '../../../shared/pipes/hora.pipe';

import { EventosService } from '../../../core/services/eventos.service';
import { refrescarMientrasVisible } from '../../../core/utils/refresco';
@Component({
  selector: 'jobsy-admin-dashboard',
  standalone: true,
  imports: [FechaHoraPipe, IconComponent, RouterLink, CopPipe, BarChartComponent, LoadingSpinnerComponent, DatePipe, ConfirmacionComponent],
  templateUrl: './tablero.html',
  styleUrl: './tablero.scss',
})
export class AdminDashboardPage implements OnInit {
  private adminService = inject(AdminService);
  private eventos = inject(EventosService);
  private destroyRef = inject(DestroyRef);
  private store = inject(AdminStore);
  private reportService = inject(ReportService);

  readonly stats = signal<AdminStats | undefined>(undefined);
  readonly recentOrders = signal<Order[]>([]);
  readonly estados = ESTADO_PEDIDO;
  readonly cargando = signal(true);
  readonly recargando = signal(false);
  /** Antes un fallo dejaba el tablero en ceros sin decirlo (Front#88). */
  readonly errorCarga = signal('');
  /** Momento real de la última carga (antes era un texto fijo de marzo). */
  readonly cargadoEn = signal(new Date());
  /** Pedido que espera confirmación de reembolso. */
  readonly porReembolsar = signal<Order | null>(null);

  // Estos vienen del almacen editable: reflejan lo que acabas de cambiar.
  readonly topProducts = this.store.products;
  readonly totalProductos = this.store.totalProductos;
  readonly stockCritico = this.store.stockCritico;
  readonly valorInventario = this.store.valorInventario;
  readonly reportesAbiertos = this.reportService.reportesAbiertos;
  readonly porReponer = this.store.porReponer;

  readonly ano = new Date().getFullYear();

  /** Ventas del año por mes, en miles de pesos; el mes en curso va resaltado. */
  readonly ventas = signal<BarDatum[]>([]);

  /** Se recalcula solo cuando editas productos o reportes. */
  readonly resumen = computed(() => {
    return [
      { label: 'Productos', value: String(this.totalProductos()), delta: 'en catálogo', tone: 'up' },
      { label: 'Reportes abiertos', value: String(this.reportesAbiertos()), delta: 'por atender', tone: this.reportesAbiertos() > 0 ? 'down' : 'up' },
      { label: 'Stock crítico', value: String(this.stockCritico()), delta: this.stockCritico() > 0 ? 'Reponer ya' : 'Todo en orden', tone: this.stockCritico() > 0 ? 'down' : 'up' },
    ];
  });

  /** Actividad armada con lo que hay en la base: pedidos, stock y reportes. */
  readonly actividad = computed(() => [
    ...this.recentOrders().map((o) => ({
      icon: 'package',
      text: `Pedido ${o.numero} ${o.estado}${o.items[0] ? ' - ' + o.items[0].nombre : ''}`,
      fecha: o.fecha as string | undefined,
    })),
    ...this.porReponer()
      .filter((p) => nivelStock(p.stock) !== 'ok')
      .map((p) => ({ icon: 'triangle-alert', text: `Stock bajo en ${p.nombre} - quedan ${p.stock} unidades`, fecha: undefined })),
    ...(this.reportesAbiertos() > 0
      ? [{ icon: 'bell', text: `${this.reportesAbiertos()} reporte(s) de soporte por atender`, fecha: undefined }]
      : []),
  ]);

  /** Mensaje del ultimo reembolso o del motivo por el que no se pudo. */
  readonly avisoReembolso = signal('');
  readonly reembolsando = signal<string | null>(null);

  ngOnInit(): void {
    refrescarMientrasVisible(this.destroyRef, () => this.cargar(), 60_000, this.eventos.vivo('pedidos', 'productos', 'reportes'));
    this.cargar();
  }

  /** Carga (o recarga) todo el tablero desde el servidor. */
  cargar(): void {
    this.recargando.set(true);
    this.errorCarga.set('');
    this.adminService.stats().subscribe({
      next: (s) => {
        this.stats.set(s);
        this.cargadoEn.set(new Date());
        this.cargando.set(false);
        this.recargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeDe(e, 'No pudimos cargar el tablero.'));
        this.cargando.set(false);
        this.recargando.set(false);
      },
    });

    this.adminService.recentOrders(4).subscribe({ next: (o) => this.recentOrders.set(o), error: () => {} });

    const mesActual = new Date().getMonth();
    this.adminService.salesByMonth().subscribe({
      next: (puntos) =>
        this.ventas.set(
          puntos.map((p, i) => ({ label: p.mes, value: Math.round(p.ventas / 1000), destacado: i === mesActual })),
        ),
      error: () => {},
    });
  }

  /** Solo se reembolsa lo que ya se cobro. */
  reembolsable(o: Order): boolean {
    return ['pagado', 'procesando', 'enviado', 'entregado', 'devolucion_solicitada'].includes(o.estado);
  }

  /** Siguiente paso del ciclo de envio (MID#54), o null si ya no avanza. */
  siguiente(o: Order): { estado: 'procesando' | 'enviado' | 'entregado'; texto: string } | null {
    if (o.estado === 'pagado') return { estado: 'procesando', texto: 'Preparar' };
    if (o.estado === 'procesando') return { estado: 'enviado', texto: 'Marcar enviado' };
    if (o.estado === 'enviado') return { estado: 'entregado', texto: 'Marcar entregado' };
    return null;
  }

  /** Devolucion pedida por el comprador: aprobar (reembolsa) o rechazar, con motivo (MID#55). */
  readonly porResolver = signal<{ pedido: Order; aprobar: boolean } | null>(null);

  resolverDevolucion(motivo: string): void {
    const r = this.porResolver();
    this.porResolver.set(null);
    if (!r) return;
    if (motivo.trim().length < 3) {
      this.avisoReembolso.set('Escribe el motivo de la decisión.');
      return;
    }
    this.reembolsando.set(r.pedido.id);
    this.adminService.resolveReturn(r.pedido.id, r.aprobar, motivo).subscribe({
      next: (res) => {
        this.recentOrders.update((l) => l.map((x) => (x.id === r.pedido.id ? { ...x, estado: res.estado as Order['estado'] } : x)));
        this.avisoReembolso.set(res.mensaje);
        this.reembolsando.set(null);
      },
      error: (e: HttpErrorResponse) => {
        this.avisoReembolso.set(mensajeDe(e, 'No se pudo resolver la devolución.'));
        this.reembolsando.set(null);
      },
    });
  }

  avanzar(o: Order): void {
    const s = this.siguiente(o);
    if (!s) return;
    this.reembolsando.set(o.id);
    this.adminService.setOrderStatus(o.id, s.estado).subscribe({
      next: () => {
        this.recentOrders.update((lista) => lista.map((x) => (x.id === o.id ? { ...x, estado: s.estado } : x)));
        this.avisoReembolso.set(`Pedido ${o.numero}: ${s.estado}. Se avisó al comprador.`);
        this.reembolsando.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.avisoReembolso.set(mensajeDe(err, 'No se pudo cambiar el estado del pedido.'));
        this.reembolsando.set(null);
      },
    });
  }

  reembolsar(o: Order): void {
    this.porReembolsar.set(o);
  }

  confirmarReembolso(o: Order, motivo: string): void {
    this.porReembolsar.set(null);
    this.reembolsando.set(o.id);
    this.adminService.refundOrder(o.id, motivo || 'Reembolso desde el panel').subscribe({
      next: (r) => {
        this.recentOrders.update((lista) => lista.map((x) => (x.id === o.id ? { ...x, estado: 'reembolsado' as const } : x)));
        this.avisoReembolso.set(r.mensaje);
        this.reembolsando.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.avisoReembolso.set(mensajeDe(err, 'No se pudo reembolsar el pedido.'));
        this.reembolsando.set(null);
      },
    });
  }

  estadoClass(estado: string): string {
    if (estado === 'entregado' || estado === 'publicado') return 'pildora_exito';
    if (estado === 'enviado') return 'pildora_info';
    if (estado === 'cancelado') return 'pildora_error';
    return 'pildora_aviso';
  }

  /** Descarga el tablero en CSV: resumen, ventas por mes, pedidos recientes e inventario. */
  exportar(): void {
    const s = this.stats();
    const filas: unknown[][] = [['Tablero Jobsy', new Date().toLocaleString('es-CO')], []];
    if (s) {
      filas.push(['Resumen', 'Valor']);
      filas.push(['Ventas del mes', s.ventasMes], ['Pedidos del mes', s.pedidosMes], ['Usuarios activos', s.usuariosActivos],
        ['Empleados activos', s.empleados], ['Empleadores activos', s.empleadores],
        ['Ingresos hoy', s.ingresosHoy], ['Pedidos hoy', s.pedidosHoy], ['Stock crítico', s.stockCritico],
        ['Calificación promedio de productos', s.resenasProductos ? s.calificacionPromedio : 'Sin reseñas'],
        ['Reseñas de productos', s.resenasProductos], []);
    }
    filas.push([`Ventas ${this.ano} (miles COP)`, 'Valor'], ...this.ventas().map((v) => [v.label, v.value]), []);
    filas.push(['Pedido', 'Fecha', 'Estado', 'Método', 'Total']);
    filas.push(...this.recentOrders().map((o) => [o.numero, o.fecha, o.estado, o.metodoPago, o.total]), []);
    filas.push(['Producto', 'Stock', 'Precio']);
    filas.push(...this.topProducts().map((p) => [p.nombre, p.stock, p.precio]));
    descargarCsv(`jobsy-tablero-${new Date().toISOString().slice(0, 10)}.csv`, filas);
  }
}
