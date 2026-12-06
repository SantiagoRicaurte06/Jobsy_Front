import { refrescarMientrasVisible } from '../../../core/utils/refresco';
import { mensajeDe } from '../../../core/utils/errores';
import { ConfirmacionComponent } from '../../../shared/components/confirmacion/confirmacion';
import { Component, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApplicationService, JobService } from '../../../core/services';
import { Application, Job, ApplicationStatus } from '../../../core/models';
import { CopPipe, UnidadPipe } from '../../../shared/pipes';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { IconComponent } from '../../../shared/components/icon/icon';

/** Postulacion enriquecida con los datos de su oferta. */
interface ApplicationRow {
  application: Application;
  job?: Job;
}

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
};

const STATUS_CLASS: Record<ApplicationStatus, string> = {
  pendiente: 'pildora_aviso',
  en_revision: 'pildora_info',
  aceptada: 'pildora_exito',
  rechazada: 'pildora_error',
};

import { EventosService } from '../../../core/services/eventos.service';

@Component({
  selector: 'jobsy-my-applications',
  standalone: true,
  imports: [IconComponent, RouterLink, CopPipe, UnidadPipe, LoadingSpinnerComponent, EmptyStateComponent, DatePipe, ConfirmacionComponent],
  templateUrl: './mis-postulaciones.html',
  styleUrl: './mis-postulaciones.scss',
})
export class MyApplicationsPage implements OnInit {
  private destroyRef = inject(DestroyRef);
  private eventos = inject(EventosService);
  private applicationService = inject(ApplicationService);
  private jobService = inject(JobService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly rows = signal<ApplicationRow[]>([]);
  readonly cargando = signal(true);
  /** Sin esto, un fallo del servidor dejaba el spinner para siempre (Front#88). */
  readonly errorCarga = signal('');
  readonly filtro = signal<ApplicationStatus | 'todas'>('todas');

  readonly filtros: { value: ApplicationStatus | 'todas'; label: string }[] = [
    { value: 'todas', label: 'Todas' },
    { value: 'pendiente', label: 'Pendientes' },
    { value: 'en_revision', label: 'En revisión' },
    { value: 'aceptada', label: 'Aceptadas' },
    { value: 'rechazada', label: 'Rechazadas' },
  ];

  readonly etiquetaFiltro = computed(() => this.filtros.find((f) => f.value === this.filtro())?.label ?? '');

  readonly visibles = computed(() => {
    const f = this.filtro();
    return f === 'todas' ? this.rows() : this.rows().filter((r) => r.application.estado === f);
  });

  cambiarFiltro(valor: ApplicationStatus | 'todas'): void {
    this.filtro.set(valor);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { estado: valor === 'todas' ? null : valor },
      replaceUrl: true,
    });
  }

  ngOnInit(): void {
    // El filtro vive en la URL para que «volver» desde una oferta lo conserve.
    const estado = this.route.snapshot.queryParamMap.get('estado');
    if (this.filtros.some((f) => f.value === estado)) this.filtro.set(estado as ApplicationStatus);
    this.cargar();
    // Si el empleador acepta o rechaza, el estado cambia sin recargar.
    refrescarMientrasVisible(this.destroyRef, () => this.cargar(), undefined, this.eventos.vivo('postulaciones', 'ofertas'));
  }

  cargar(): void {
    this.applicationService.myApplications().subscribe({ error: (e) => {
      // Un refresco fallido no borra lo que ya se veia; solo la primera carga muestra el error.
      if (this.cargando()) this.errorCarga.set(mensajeDe(e, 'No pudimos cargar tus postulaciones.'));
      this.cargando.set(false);
    }, next: (apps) => {
      this.errorCarga.set('');
      // Cruzamos cada postulacion con su oferta para mostrar titulo y precio.
      // Las ofertas ya leidas se reutilizan: no hace falta pedirlas en cada refresco.
      const ofertas = new Map(this.rows().filter((r) => r.job).map((r) => [r.application.jobId, r.job]));
      this.rows.set(apps.map((application) => ({ application, job: ofertas.get(application.jobId) })));
      this.cargando.set(false);

      apps.forEach((app) => {
        if (ofertas.has(app.jobId)) return;
        this.jobService.getById(app.jobId).subscribe((job) => {
          this.rows.update((rows) => rows.map((r) => (r.application.jobId === app.jobId ? { ...r, job } : r)));
        });
      });
    } });
  }

  label(estado: ApplicationStatus): string {
    return STATUS_LABEL[estado];
  }

  badgeClass(estado: ApplicationStatus): string {
    return STATUS_CLASS[estado];
  }

  /** Accion destructiva esperando confirmacion (Jobsy_Front#97). */
  readonly porConfirmar = signal<{ titulo: string; mensaje: string; aceptar: string; accion: () => void } | null>(null);
  readonly aviso = signal('');
  readonly retirando = signal<string | null>(null);

  cancelar(id: string, confirmado = false): void {
    if (!confirmado) {
      this.porConfirmar.set({ titulo: '¿Retirar tu postulación?', aceptar: 'Retirar postulación',
        mensaje: 'El empleador ya no la verá y no podrás deshacerlo.', accion: () => this.cancelar(id, true) });
      return;
    }
    this.retirando.set(id);
    this.aviso.set('');
    this.applicationService.cancel(id).subscribe({
      next: () => {
        this.rows.update((rows) => rows.filter((r) => r.application.id !== id));
        this.retirando.set(null);
        this.aviso.set('Postulación retirada.');
      },
      // Antes sin manejador: si fallaba, no pasaba nada y nadie se enteraba.
      error: (e) => {
        this.retirando.set(null);
        this.aviso.set(mensajeDe(e, 'No pudimos retirar la postulación.'));
      },
    });
  }
}
