import { Component, inject, input, signal, OnInit, computed } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EmployeeService, HiringService } from '../../../core/services';
import { Employee, WorkModality } from '../../../core/models';
import { CopPipe } from '../../../shared/pipes';
import { StepProgressComponent } from '../../../shared/components/step-progress/step-progress';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import * as R from '../../../core/validation/reglas';
import { mensajeDe } from '../../../core/utils/errores';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

import { HoraPipe } from '../../../shared/pipes/hora.pipe';

@Component({
  selector: 'jobsy-hiring',
  standalone: true,
  imports: [HoraPipe, CampoFechaComponent, IconComponent, FormsModule, CopPipe, StepProgressComponent, LoadingSpinnerComponent],
  templateUrl: './contratacion.html',
  styleUrl: './contratacion.scss',
})
export class HiringPage implements OnInit {
  private employeeService = inject(EmployeeService);
  private hiring = inject(HiringService);
  private router = inject(Router);

  readonly id = input.required<string>();

  readonly steps = ['Modalidad', 'Fecha y hora', 'Confirmar'];
  readonly step = signal(0);

  readonly employee = signal<Employee | undefined>(undefined);
  readonly cargando = signal(true);
  readonly done = signal(false);
  readonly enviando = signal(false);
  readonly error = signal('');

  readonly modalidad = signal<WorkModality>('por_horas');
  readonly fecha = signal('');
  readonly horaInicio = signal('08:00');
  readonly horas = signal(4);
  readonly tarifaHora = signal(30000);
  readonly direccion = signal('');

  readonly limites = R.LIMITES;
  readonly fechaMin = R.hoyISO();
  readonly fechaMax = R.hoyISO(0, 1);

  /**
   * Las tres modalidades del catalogo (catalogo.modalidades_trabajo).
   *
   * Habia una cuarta, "Contrato fijo", que viajaba como 'presencial': el
   * servidor no la reconoce y la contratacion habria fallado.
   */
  readonly modalidades: { value: WorkModality; label: string; text: string }[] = [
    { value: 'por_horas', label: 'Por horas', text: 'Pagas solo las horas trabajadas.' },
    { value: 'jornada_completa', label: 'Jornada completa', text: 'Día completo de trabajo.' },
    { value: 'fin_de_semana', label: 'Fin de semana', text: 'Sábados y domingos.' },
  ];

  readonly total = computed(() => this.horas() * this.tarifaHora());

  ngOnInit(): void {
    this.employeeService.getById(this.id()).subscribe({
      next: (e) => {
        this.employee.set(e);
        // La tarifa de partida es la de esa persona, no una cifra fija.
        if (e?.tarifaHora) this.tarifaHora.set(e.tarifaHora);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set('No pudimos cargar los datos de esta persona.');
      },
    });
  }

  /** Reglas del paso "Fecha y hora"; son las mismas que aplica el servidor. */
  private errorFechaYHora(): string | null {
    return R.primero(
      R.fechaServicio(this.fecha()),
      R.hora(this.horaInicio()),
      R.rango('El número de horas', this.horas(), R.LIMITES.horasMin, R.LIMITES.horasMax),
      R.tarifa(this.tarifaHora()),
      R.direccion(this.direccion()),
    );
  }

  next(): void {
    if (this.step() === 1) {
      const invalido = this.errorFechaYHora();
      if (invalido) {
        this.error.set(invalido);
        return;
      }
    }
    this.error.set('');
    this.step.update((s) => Math.min(s + 1, this.steps.length - 1));
  }

  back(): void {
    this.step.update((s) => Math.max(s - 1, 0));
  }

  confirmar(): void {
    const invalido = this.errorFechaYHora();
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    this.enviando.set(true);
    this.error.set('');

    // Contratacion directa: no hay oferta ni postulacion previas, las crea el
    // servidor a partir de esto.
    this.hiring
      .direct({
        empleadoId: this.id(),
        titulo: `Servicio con ${this.employee()?.nombre ?? 'Jobsy'}`,
        direccion: this.direccion().trim(),
        // El servidor solo acepta ciudades donde opera Jobsy.
        ciudad: (R.CIUDADES as readonly string[]).includes(this.employee()?.ciudad ?? '') ? this.employee()?.ciudad : undefined,
        fechaInicio: this.fecha(),
        horaInicio: this.horaInicio(),
        duracionHoras: this.horas(),
        tarifa: this.tarifaHora(),
        modalidad: this.modalidad(),
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.done.set(true);
        },
        error: (e: HttpErrorResponse) => {
          this.enviando.set(false);
          this.error.set(mensajeDe(e, 'No pudimos completar la contratación.'));
        },
      });
  }

  goHome(): void {
    this.router.navigate(['/empleados']);
  }
}
