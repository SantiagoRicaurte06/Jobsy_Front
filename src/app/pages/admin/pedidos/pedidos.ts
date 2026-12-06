import { Component, OnInit, inject, input, signal, DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AdminService } from '../../../core/services';
import { ESTADO_PEDIDO, Order, OrderStatus } from '../../../core/models';
import { CopPipe } from '../../../shared/pipes/cop.pipe';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';
import { camposDe, mensajeDe } from '../../../core/utils/errores';

type Avance = 'procesando' | 'enviado' | 'entregado';

/** Siguiente paso del ciclo de envío (MID#54). */
const SIGUIENTE: Partial<Record<OrderStatus, { estado: Avance; texto: string }>> = {
  pagado: { estado: 'procesando', texto: 'Preparar' },
  procesando: { estado: 'enviado', texto: 'Marcar enviado' },
  enviado: { estado: 'entregado', texto: 'Marcar entregado' },
};

/** Pedidos de la tienda: filtros, búsqueda, detalle y seguimiento del envío (MID#84). */
import { FechaHoraPipe } from '../../../shared/pipes/hora.pipe';

import { EventosService } from '../../../core/services/eventos.service';
import { refrescarMientrasVisible } from '../../../core/utils/refresco';
@Component({
  selector: 'jobsy-admin-pedidos',
  standalone: true,
  imports: [FechaHoraPipe, FormsModule, DatePipe, CopPipe, CampoFechaComponent],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.scss',
})
export class AdminPedidosPage implements OnInit {
  private admin = inject(AdminService);
  private eventos = inject(EventosService);
  private destroyRef = inject(DestroyRef);
  /** ?q= desde el tablero («Marcar enviado»). */
  readonly qInicial = input<string>('', { alias: 'q' });

  readonly estados = ESTADO_PEDIDO;
  readonly opcionesEstado = Object.entries(ESTADO_PEDIDO) as [OrderStatus, string][];
  estado = '';
  desde = '';
  hasta = '';
  q = '';

  readonly pedidos = signal<Order[]>([]);
  readonly pagina = signal(1);
  readonly total = signal(0);
  readonly hayMas = signal(false);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');
  readonly abierto = signal<string | null>(null);
  readonly ocupado = signal<string | null>(null);
  /** Pedido al que se le está cargando la guía. */
  readonly enviando = signal<Order | null>(null);
  readonly erroresGuia = signal<Record<string, string>>({});
  guia = { transportadora: '', numeroGuia: '', urlRastreo: '' };

  ngOnInit(): void {
    refrescarMientrasVisible(this.destroyRef, () => this.buscar(this.pagina()), 60_000, this.eventos.vivo('pedidos'));
    this.q = this.qInicial();
    this.buscar();
  }

  buscar(pagina = 1): void {
    this.cargando.set(true);
    this.error.set('');
    this.admin.orders({ estado: this.estado, desde: this.desde, hasta: this.hasta, q: this.q.trim(), page: pagina, pageSize: 20 }).subscribe({
      next: (r) => {
        this.pedidos.set(r.items);
        this.pagina.set(r.page);
        this.total.set(r.total);
        this.hayMas.set(!!r.hasMore);
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDe(e, 'No se pudieron cargar los pedidos.'));
      },
    });
  }

  limpiar(): void {
    this.estado = this.desde = this.hasta = this.q = '';
    this.buscar();
  }

  siguiente(o: Order) {
    return SIGUIENTE[o.estado] ?? null;
  }

  avanzar(o: Order): void {
    const s = this.siguiente(o);
    if (!s) return;
    if (s.estado === 'enviado') {
      this.guia = { transportadora: '', numeroGuia: '', urlRastreo: '' };
      this.erroresGuia.set({});
      this.enviando.set(o);
      return;
    }
    this.cambiar(o, s.estado);
  }

  confirmarEnvio(): void {
    const o = this.enviando();
    if (!o) return;
    const errores: Record<string, string> = {};
    if (!this.guia.transportadora.trim()) errores['transportadora'] = 'Indica la transportadora.';
    if (!this.guia.numeroGuia.trim()) errores['numeroGuia'] = 'Indica el número de guía.';
    if (this.guia.urlRastreo.trim() && !this.guia.urlRastreo.trim().startsWith('https://')) errores['urlRastreo'] = 'Debe empezar por https://';
    this.erroresGuia.set(errores);
    if (Object.keys(errores).length) return;
    this.cambiar(o, 'enviado', { ...this.guia });
  }

  private cambiar(o: Order, estado: Avance, guia?: { transportadora: string; numeroGuia: string; urlRastreo: string }): void {
    this.ocupado.set(o.id);
    this.admin.setOrderStatus(o.id, estado, guia).subscribe({
      next: (r) => {
        this.pedidos.update((l) => l.map((x) => (x.id === o.id ? { ...x, ...r, estado } : x)));
        this.aviso.set(`Pedido ${o.numero}: ${ESTADO_PEDIDO[estado]}. Se avisó al comprador.`);
        this.enviando.set(null);
        this.ocupado.set(null);
      },
      error: (e: HttpErrorResponse) => {
        this.erroresGuia.set(camposDe(e));
        this.aviso.set(mensajeDe(e, 'No se pudo cambiar el estado del pedido.'));
        this.ocupado.set(null);
      },
    });
  }
}
