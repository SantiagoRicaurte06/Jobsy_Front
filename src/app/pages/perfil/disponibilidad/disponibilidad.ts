import { Component, OnInit, inject, signal } from '@angular/core';
import * as R from '../../../core/validation/reglas';
import { seguirCambios } from '../../../core/utils/cambios';
import { HttpErrorResponse } from '@angular/common/http';
import { EmployeeService, ScheduleSlot } from '../../../core/services';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import { camposDe, mensajeDe } from '../../../core/utils/errores';
import { FormsModule } from '@angular/forms';
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

const DIAS = [
  { value: 'lun', label: 'Lunes' }, { value: 'mar', label: 'Martes' }, { value: 'mie', label: 'Miercoles' },
  { value: 'jue', label: 'Jueves' }, { value: 'vie', label: 'Viernes' }, { value: 'sab', label: 'Sabado' },
  { value: 'dom', label: 'Domingo' },
];

/** El empleado define en que dias y horas puede trabajar; es lo que ven los empleadores al agendar. */
@Component({
  selector: 'jobsy-availability',
  standalone: true,
  imports: [CampoFechaComponent, FormsModule, LoadingSpinnerComponent, IconComponent],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.scss',
})
export class AvailabilityPage implements OnInit {
  private employees = inject(EmployeeService);

  readonly dias = DIAS;
  readonly franjas = signal<ScheduleSlot[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly guardado = signal(false);
  readonly error = signal('');

  /** Cambios sin guardar (Jobsy_Front#97). */
  private readonly cambios = seguirCambios(() => this.franjas());
  readonly hayCambios = this.cambios.hayCambios;

  ngOnInit(): void {
    this.employees.myAvailability().subscribe({
      next: (f) => { this.franjas.set(f ?? []); this.cambios.marcar(); this.cargando.set(false); },
      error: () => { this.error.set('No pudimos cargar tu disponibilidad.'); this.cargando.set(false); },
    });
  }

  de(dia: string): ScheduleSlot[] {
    return this.franjas().filter((f) => f.dia === dia);
  }

  /** Siguiente franja libre del dia; null si ya tiene el maximo (MID#59). */
  libre(dia: string): { horaInicio: string; horaFin: string } | null {
    return this.de(dia).length >= R.MAX_FRANJAS_DIA ? null : R.franjaLibre(this.de(dia));
  }

  agregar(dia: string): void {
    // Antes siempre 08:00-12:00: dos clics creaban una franja duplicada.
    const f = this.libre(dia);
    if (!f) return;
    this.franjas.update((l) => [...l, { dia, ...f }]);
    this.guardado.set(false);
  }

  quitar(f: ScheduleSlot): void {
    this.franjas.update((l) => l.filter((x) => x !== f));
    this.guardado.set(false);
  }

  cambiar(f: ScheduleSlot, campo: 'horaInicio' | 'horaFin', valor: string): void {
    this.franjas.update((l) => l.map((x) => (x === f ? { ...x, [campo]: valor } : x)));
    this.guardado.set(false);
  }

  /** Errores por franja, con la misma ruta que usa el MID: franjas[2].horaFin. */
  readonly campos = signal<Record<string, string>>({});

  /** Primer error de una franja (se pinta debajo de ella). */
  errorDe(f: ScheduleSlot): string | null {
    const i = this.franjas().indexOf(f);
    const c = this.campos();
    return c[`franjas[${i}].horaInicio`] ?? c[`franjas[${i}].horaFin`] ?? c[`franjas[${i}].dia`] ?? c[`franjas[${i}].nota`] ?? null;
  }

  guardar(): void {
    const campos = R.franjas(this.franjas());
    this.campos.set(campos);
    const n = Object.keys(campos).length;
    if (n) {
      this.error.set(n === 1 ? 'Revisa la franja marcada.' : `Revisa las ${n} franjas marcadas.`);
      return;
    }
    this.guardando.set(true);
    this.error.set('');
    this.employees.setMyAvailability(this.franjas()).subscribe({
      next: (f) => { this.franjas.set(f ?? []); this.cambios.marcar(); this.guardando.set(false); this.guardado.set(true); },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        this.campos.set(camposDe(e));
        this.error.set(mensajeDe(e, 'No pudimos guardar tu disponibilidad.'));
      },
    });
  }
}
