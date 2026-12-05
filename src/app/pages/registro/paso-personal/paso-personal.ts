
import { Component, effect, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { HttpErrorResponse } from "@angular/common/http";
import { AuthService, ProfileService, RegistrationService } from "../../../core/services";
import { camposDe, enfocarPrimerError, mensajeDe } from '../../../core/utils/errores';
import * as R from "../../../core/validation/reglas";
import { StepProgressComponent } from "../../../shared/components/step-progress/step-progress";
import { CampoFechaComponent } from '../../../shared/components/campo-fecha/campo-fecha';

@Component ({
  selector: 'jobsy-step-personal',
  standalone: true,
  imports: [CampoFechaComponent, FormsModule, StepProgressComponent],
  templateUrl: './paso-personal.html',
  styleUrl: './paso-personal.scss',
})
export class StepPersonalPage {
  private registration = inject(RegistrationService);
  private router = inject(Router);
  private perfil = inject(ProfileService);
  readonly guardando = signal(false);

  readonly steps = this.registration.steps;

  readonly nacionalidad = signal(this.registration.draft().nacionalidad || 'Colombiana');
  readonly genero = signal(this.registration.draft().genero);
  readonly fechaNacimiento = signal(this.registration.draft().fechaNacimiento);
  readonly documento = signal(this.registration.draft().documento);
  readonly error = signal('');

  constructor() {
    // El documento no se guarda en el navegador: tras recargar se relee del servidor (Front#122).
    if (!this.documento() && inject(AuthService).isLoggedIn()) {
      this.perfil.miDocumento().subscribe({ next: (r) => { if (r.documento && !this.documento()) this.documento.set(r.documento); }, error: () => {} });
    }
  }

  /** Limites del selector de fecha: entre 18 y 80 anos. */
  readonly fechaMax = R.hoyISO(0, -R.LIMITES.edadMin);
  readonly fechaMin = R.hoyISO(0, -R.LIMITES.edadMax);

  readonly nacionalidades = ['Colombiana', 'Venezolana', 'Ecuatoriana', 'Peruana', 'Otra'];
  readonly generos = ['Femenino', 'Masculino', 'No binario', 'Prefiero no decirlo'];

  /** Lo escrito se guarda en el borrador al momento: retroceder o recargar no lo pierde (Jobsy_Front#94). */
  private readonly guardarAlEscribir = effect(() => this.registration.patch({ nacionalidad: this.nacionalidad(), genero: this.genero(), fechaNacimiento: this.fechaNacimiento(), documento: this.documento() }));

  back():void {
    this.router.navigate(['/registro/checklist']);
  }

  /** Error de cada campo, debajo del campo (Jobsy_Front#88). */
  readonly errores = signal<Record<string, string | null>>({});

  next():void {
    // Sin puntos ni espacios: "1.234.567.890" se guarda como 1234567890.
    const documento = this.documento().replace(/[. ]/g, '');
    const e: Record<string, string | null> = {
      genero: this.genero() ? null : 'Elige una opción de género.',
      fecha: this.fechaNacimiento() ? R.fechaNacimiento(this.fechaNacimiento()) : 'Indica tu fecha de nacimiento.',
      documento: documento ? R.documento(documento, this.nacionalidad() === 'Colombiana') : 'Escribe tu número de documento.',
    };
    this.errores.set(e);
    const n = Object.values(e).filter(Boolean).length;
    if (n) {
      this.error.set(n === 1 ? 'Revisa el campo marcado.' : `Revisa los ${n} campos marcados.`);
      enfocarPrimerError(e, { genero: 'genero-0' });
      return;
    }
    this.error.set('');

    const datos = { nacionalidad: this.nacionalidad(), genero: this.genero(), fechaNacimiento: this.fechaNacimiento(), documento };
    this.registration.patch(datos);

    // La cuenta ya existe: el paso se guarda en el servidor y así recargar no pierde el documento (Front#122).
    this.guardando.set(true);
    this.perfil.update(datos).subscribe({
      next: () => {
        this.guardando.set(false);
        const siguiente = this.registration.rol() === 'empleador' ? '/registro/paso-3' : '/registro/paso-2';
        this.router.navigate([siguiente]);
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.errores.set(camposDe(err));
        this.error.set(mensajeDe(err, 'No pudimos guardar tus datos. Intenta de nuevo.'));
      },
    });
  }
}