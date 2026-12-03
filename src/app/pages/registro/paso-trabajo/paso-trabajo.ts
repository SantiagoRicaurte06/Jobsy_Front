
import { Component, effect, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { RegistrationService } from "../../../core/services";
import { WorkModality } from "../../../core/models";
import { StepProgressComponent } from "../../../shared/components/step-progress/step-progress";
import { IconComponent } from '../../../shared/components/icon/icon';
import * as R from '../../../core/validation/reglas';

@Component({
  selector: 'jobsy-step-work',
  standalone: true,
  imports: [IconComponent, FormsModule, StepProgressComponent],
  templateUrl: './paso-trabajo.html',
  styleUrl: './paso-trabajo.scss'
})
export class StepWorkPage {
  private registration = inject(RegistrationService);
  private router = inject(Router);

  readonly steps = this.registration.steps;

  readonly modalidades = signal<WorkModality[]>(this.registration.draft().modalidades);
  readonly especialidades = signal<string[]>(this.registration.draft().especialidades);
  readonly experiencia = signal(this.registration.draft().experiencia);
  readonly aniosExperiencia = signal<number | null>(this.registration.draft().aniosExperiencia ?? null);
  readonly error = signal('');

  readonly opcionesModalidad: { value: WorkModality; icon: string; label: string; text: string }[] = [
    { value: 'por_horas', icon: 'timer', label: 'Por horas', text: 'Trabajos puntuales de pocas horas.' },
    { value: 'jornada_completa', icon: 'calendar', label: 'Jornada completa', text: 'Días completos de trabajo.' },
    { value: 'fin_de_semana', icon: 'sun', label: 'Fin de semana', text: 'Solo sábados y domingos.' },
  ];

  readonly opcionesEspecialidad = [
    'Limpieza profunda', 'Cocina', 'Planchado', 'Zonas verdes',
    'Cuidado de niños', 'Cuidado de adultos', 'Mascotas', 'Bioseguridad'
  ];

  toggleModalidad(m: WorkModality): void {
    this.modalidades.update((list) =>
      list.includes(m) ? list.filter((x) => x !== m) : [...list, m],
    );
  }

  toggleEspecialidades(e: string): void {
    this.especialidades.update((list) =>
      list.includes(e) ? list.filter((x) => x !==e) : [...list, e],
    );
  }

  /** Lo escrito se guarda en el borrador al momento: retroceder o recargar no lo pierde (Jobsy_Front#94). */
  private readonly guardarAlEscribir = effect(() => this.registration.patch({ modalidades: this.modalidades(), especialidades: this.especialidades(), experiencia: this.experiencia(), aniosExperiencia: this.aniosExperiencia() }));

  back(): void {
    this.router.navigate(['/registro/paso-1']);
  }

  next(): void {
    if (!this.modalidades().length) {
      this.error.set('Elige al menos una modalidad de trabajo.');
      return;
    }
    const anios = this.aniosExperiencia();
    if (anios == null || anios < 0 || anios > 60 || !Number.isInteger(anios)) {
      this.error.set('Indica tus años de experiencia (de 0 a 60).');
      return;
    }
    const invalido = R.texto('La experiencia', this.experiencia(), 0, 1000);
    if (invalido) {
      this.error.set(invalido);
      return;
    }

    this.registration.patch({
      modalidades: this.modalidades(),
      especialidades: this.especialidades(),
      experiencia: this.experiencia(),
      aniosExperiencia: anios,
    });
    this.router.navigate(['/registro/paso-3'])
  }
}