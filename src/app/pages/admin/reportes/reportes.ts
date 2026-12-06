import { debounceTime } from 'rxjs';
import { Component, DestroyRef, ElementRef, inject, signal, computed, effect, viewChild, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AdminService, AuthService, ReportService } from '../../../core/services';
import { CambioReporte, Report, ReportMessage, ReportStatus } from '../../../core/models';
import { ModalComponent } from '../../../shared/components/modal/modal';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { IconComponent } from '../../../shared/components/icon/icon';
import { camposDe, mensajeDe } from '../../../core/utils/errores';
import { comoRefresco } from '../../../core/utils/refresco';
import { AjusteContactoComponent } from './ajuste-contacto';
import { AvisosService } from '../../../core/services/avisos.service';

const ETIQUETA: Record<ReportStatus, string> = {
  abierto: 'Abierto',
  en_proceso: 'En proceso',
  resuelto: 'Resuelto',
  cerrado: 'Cerrado',
};

import { EventosService } from '../../../core/services/eventos.service';

@Component({
  selector: 'jobsy-admin-reports',
  standalone: true,
  imports: [IconComponent, FormsModule, ModalComponent, EmptyStateComponent, DatePipe, AjusteContactoComponent],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class AdminReportsPage implements OnInit {
  private reportService = inject(ReportService);
  private eventos = inject(EventosService);
  private admin = inject(AdminService);
  private auth = inject(AuthService);

  /** «Mis reportes»: los que tiene asignados este agente (MID#64). */
  readonly soloMios = signal(false);
  /** Historial de estados del reporte abierto (MID#64). */
  readonly historial = signal<CambioReporte[]>([]);
  /** Accion pendiente de un motivo (retirar o un cambio que lo exige). */
  readonly pideMotivo = signal<{ titulo: string; aceptar: string; accion: (motivo: string) => void } | null>(null);
  readonly motivo = signal('');
  private destroyRef = inject(DestroyRef);
  private hiloAdmin = viewChild<ElementRef<HTMLElement>>('hiloAdmin');

  constructor() {
    // Al abrir un hilo o llegar mensajes se baja al ultimo.
    effect(() => {
      this.seleccionado()?.mensajes?.length;
      const el = this.hiloAdmin()?.nativeElement;
      if (el) setTimeout(() => (el.scrollTop = el.scrollHeight));
    });
  }

  readonly reports = this.reportService.reports;
  readonly cargando = this.reportService.cargando;

  ngOnInit(): void {
    // Como administrador: los reportes de todos, no solo los propios.
    this.reportService.cargar(true);

    // Los mensajes nuevos de los usuarios llegan solos: el hilo abierto cada
    // 5 s y la lista cada 15 s, mientras la pestana este a la vista.
    let vuelta = 0;
    const refrescar = (todo: boolean) => {
      if (document.hidden) return;
      const id = this.seleccionadoId();
      if (id) this.reportService.cargarHilo(id, true);
      if (todo) this.reportService.cargar(true, true);
    };
    // Con el flujo en vivo conectado no se sondea: llega el aviso (MID#86).
    const temporizador = setInterval(() => {
      if (!this.eventos.conectado()) comoRefresco(() => refrescar(++vuelta % 3 === 0));
    }, 5000);
    const alVolver = () => comoRefresco(() => refrescar(true));
    const vivo = this.eventos.de('reportes').pipe(debounceTime(300)).subscribe(alVolver);
    document.addEventListener('visibilitychange', alVolver);
    this.destroyRef.onDestroy(() => {
      vivo.unsubscribe();
      clearInterval(temporizador);
      document.removeEventListener('visibilitychange', alVolver);
    });
  }

  /** El ultimo mensaje es del usuario (o aun nadie le ha contestado). */
  esperando(r: Report): boolean {
    if (r.estado === 'resuelto' || r.estado === 'cerrado') return false;
    return !r.ultimoMensaje || r.ultimoMensaje.autor === 'usuario';
  }

  /** El hilo con la descripcion como primer mensaje, que es como lo vio el usuario. */
  hilo(r: Report): ReportMessage[] {
    return [{ autor: 'usuario', texto: r.descripcion || r.asunto, fecha: r.fecha }, ...(r.mensajes ?? [])];
  }

  quien(r: Report): string {
    return r.reportante || `Usuario #${r.reportanteId}`;
  }

  readonly abiertos = this.reportService.reportesAbiertos;
  readonly enProceso = this.reportService.reportesEnProceso;
  readonly resueltos = this.reportService.reportesResueltos;

  readonly filtro = signal<ReportStatus | 'todos'>('todos');
  private avisos = inject(AvisosService);

  /** Reporte abierto en el panel de detalle (por id, para que el hilo se refresque). */
  readonly seleccionadoId = signal<string | null>(null);
  readonly seleccionado = computed(
    () => this.reports().find((r) => r.id === this.seleccionadoId()) ?? null,
  );
  readonly respuesta = signal('');

  readonly estados: ReportStatus[] = ['abierto', 'en_proceso', 'resuelto', 'cerrado'];

  readonly filtros: { value: ReportStatus | 'todos'; label: string }[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'abierto', label: 'Abiertos' },
    { value: 'en_proceso', label: 'En proceso' },
    { value: 'resuelto', label: 'Resueltos' },
    { value: 'cerrado', label: 'Cerrados' },
  ];

  readonly etiquetaFiltro = computed(() => this.filtros.find((f) => f.value === this.filtro())?.label ?? '');

  readonly visibles = computed(() => {
    const f = this.filtro();
    const yo = this.auth.user()?.id;
    const lista = this.reports()
      .filter((r) => f === 'todos' || r.estado === f)
      .filter((r) => !this.soloMios() || r.asignadoId === yo);

    // Primero los que esperan respuesta, luego por estado y por actividad.
    const orden: Record<ReportStatus, number> = {
      abierto: 0, en_proceso: 1, resuelto: 2, cerrado: 3,
    };
    return [...lista].sort(
      (a, b) =>
        Number(this.esperando(b)) - Number(this.esperando(a)) ||
        orden[a.estado] - orden[b.estado] ||
        (b.actividad ?? b.fecha).localeCompare(a.actividad ?? a.fecha),
    );
  });

  abrir(id: string): void {
    this.seleccionadoId.set(id);
    this.respuesta.set('');
    this.reportService.cargarHilo(id, true);
    this.cargarHistorial(id);
  }

  private cargarHistorial(id: string): void {
    this.historial.set([]);
    this.admin.reportHistory(id).subscribe({ next: (h) => this.historial.set(h ?? []), error: () => {} });
  }

  confirmarMotivo(): void {
    const p = this.pideMotivo();
    const m = this.motivo().trim();
    if (!p || m.length < 5) return;
    this.pideMotivo.set(null);
    this.motivo.set('');
    p.accion(m);
  }

  /** Ctrl+Enter envia la respuesta. */
  alTeclear(e: KeyboardEvent): void {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.responder();
    }
  }

  cerrarDetalle(): void {
    this.seleccionadoId.set(null);
  }

  cambiarEstado(id: string, estado: ReportStatus, alTerminar?: () => void, motivo?: string): void {
    const antes = this.reports().find((r) => r.id === id)?.estado;
    this.reportService.fijarEstadoLocal(id, estado);
    this.reportService.setStatus(id, estado, motivo).subscribe({
      next: () => {
        alTerminar?.();
        if (this.seleccionadoId() === id) this.cargarHistorial(id);
      },
      error: (e: HttpErrorResponse) => {
        if (antes) this.reportService.fijarEstadoLocal(id, antes);
        // Reabrir o saltarse pasos exige motivo (MID#64): se pide y se reintenta.
        if (e.status === 400 && camposDe(e)['motivo'] && !motivo) {
          this.pideMotivo.set({ titulo: `Motivo para pasar a «${ETIQUETA[estado]}»`, aceptar: 'Cambiar estado',
            accion: (m) => this.cambiarEstado(id, estado, alTerminar, m) });
          return;
        }
        this.avisos.error(mensajeDe(e, 'No pudimos cambiar el estado.'));
      },
    });
  }

  /** Envia la respuesta del agente al hilo del usuario. */
  responder(): void {
    const r = this.seleccionado();
    const texto = this.respuesta().trim();
    if (!r || !texto) return;

    this.respuesta.set('');
    this.reportService.addSupportMessage(r.id, texto).subscribe({
      next: (m) => {
        this.reportService.anexarMensaje(r.id, m);
        // El servidor lo deja como respondido, que aqui se ve "en proceso".
        this.reportService.fijarEstadoLocal(r.id, 'en_proceso');
        this.avisos.exito('Respuesta enviada al usuario.');
      },
      error: (e: HttpErrorResponse) => {
        this.respuesta.set(texto);
        this.avisos.error(mensajeDe(e, 'No pudimos enviar la respuesta.'));
      },
    });
  }

  /** Marca como resuelto y cierra el detalle. */
  resolver(): void {
    const r = this.seleccionado();
    if (!r) return;

    // El aviso llega con la respuesta del servidor, no antes.
    this.cambiarEstado(r.id, 'resuelto', () => this.avisos.exito(`"${r.asunto}" resuelto.`));
    this.seleccionadoId.set(null);
  }

  /** Retirar exige motivo, que queda en el historial (MID#64). */
  eliminar(id: string, asunto: string, motivo?: string): void {
    if (!motivo) {
      this.pideMotivo.set({ titulo: `¿Por qué retiras «${asunto}»?`, aceptar: 'Retirar reporte',
        accion: (m) => this.eliminar(id, asunto, m) });
      return;
    }
    this.reportService.quitarLocal(id);
    if (this.seleccionadoId() === id) this.seleccionadoId.set(null);
    this.reportService.deleteReport(id, motivo).subscribe({
      next: () => this.avisos.exito(`"${asunto}" retirado.`),
      error: (e: HttpErrorResponse) => {
        this.reportService.cargar(true);
        this.avisos.error(mensajeDe(e, 'No pudimos retirar el reporte.'));
      },
    });
  }

  etiqueta(estado: ReportStatus): string {
    return ETIQUETA[estado];
  }

  /** "2026-03-04T10:02:00" -> "4 mar, 10:02"; "2026-03-04" -> "4 mar". */
  cuando(fecha: string): string {
    const d = new Date(fecha);
    if (isNaN(d.getTime())) return fecha;
    const opts: Intl.DateTimeFormatOptions = fecha.includes('T')
      ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'short' };
    return d.toLocaleString('es-CO', opts);
  }

  badgeClass(estado: ReportStatus): string {
    if (estado === 'resuelto') return 'pildora_exito';
    if (estado === 'en_proceso') return 'pildora_info';
    if (estado === 'cerrado') return 'pildora_aviso';
    return 'pildora_error';
  }

  iconoTipo(tipo: string): string {
    const t = tipo.toLowerCase();
    if (t.includes('pago')) return 'credit-card';
    if (t.includes('usuario')) return 'flag';
    if (t.includes('sugerencia')) return 'lightbulb';
    return 'bug';
  }

}
