import { Component, computed, inject, input, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { JobService, ApplicationService } from '../../../core/services';
import { Job, esMensual } from '../../../core/models';
import { CopPipe, UnidadPipe } from '../../../shared/pipes';
import { StepProgressComponent } from '../../../shared/components/step-progress/step-progress';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import * as R from '../../../core/validation/reglas';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

@Component({
  selector: 'jobsy-apply-wizard',
  standalone: true,
  imports: [CampoFechaComponent, IconComponent, FormsModule, RouterLink, CopPipe, UnidadPipe, StepProgressComponent, LoadingSpinnerComponent],
  templateUrl: './asistente-postulacion.html',
  styleUrl: './asistente-postulacion.scss',
})
export class ApplyWizardPage implements OnInit {
  private jobService = inject(JobService);
  private applicationService = inject(ApplicationService);
  private router = inject(Router);

  readonly id = input.required<string>();

  readonly steps = ['Revisar oferta', 'Tu disponibilidad', 'Mensaje', 'Confirmar', 'Listo'];
  readonly step = signal(0);

  readonly job = signal<Job | undefined>(undefined);
  readonly cargando = signal(true);
  readonly sending = signal(false);

  // ---- Datos del formulario ----
  readonly dias = signal<string[]>([]);
  readonly horaInicio = signal('08:00');
  readonly horaFin = signal('16:00');
  readonly tarifa = signal<number | null>(null);
  readonly mensaje = signal('');
  readonly aceptaCondiciones = signal(false);
  readonly error = signal('');

  readonly diasSemana = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom'];
  readonly limites = R.LIMITES;
  readonly mensual = computed(() => esMensual(this.job()?.modalidad));

  ngOnInit(): void {
    this.jobService.getById(this.id()).subscribe((job) => {
      this.job.set(job);
      this.tarifa.set(job?.precioHora ?? null);
      this.cargando.set(false);
    });
  }

  toggleDia(d: string): void {
    this.dias.update((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]));
  }

  next(): void {
    this.error.set('');

    if (this.step() === 1 && !this.dias().length) {
      this.error.set('Selecciona al menos un día disponible.');
      return;
    }
    if (this.step() === 1) {
      const invalido = R.primero(R.franja(this.horaInicio(), this.horaFin()), R.pago(this.tarifa(), this.job()?.modalidad));
      if (invalido) {
        this.error.set(invalido);
        return;
      }
    }
    if (this.step() === 2) {
      const invalido = R.texto('El mensaje', this.mensaje(), 20, 1000);
      if (invalido) {
        this.error.set(invalido);
        return;
      }
    }

    this.step.update((s) => Math.min(s + 1, this.steps.length - 2));
  }

  back(): void {
    this.error.set('');
    this.step.update((s) => Math.max(s - 1, 0));
  }

  submit(): void {
    if (!this.aceptaCondiciones()) {
      this.error.set('Debes aceptar las condiciones para postularte.');
      return;
    }

    this.sending.set(true);
    this.applicationService.apply(this.id(), {
      mensaje: this.mensaje(),
      dias: this.dias(),
      horaInicio: this.horaInicio(),
      horaFin: this.horaFin(),
      tarifa: this.tarifa(),
    }).subscribe({
      next: () => {
        this.sending.set(false);
        this.step.set(this.steps.length - 1);
      },
      error: () => {
        this.error.set('No pudimos enviar tu postulación. Intenta de nuevo.');
        this.sending.set(false);
      },
    });
  }
}
