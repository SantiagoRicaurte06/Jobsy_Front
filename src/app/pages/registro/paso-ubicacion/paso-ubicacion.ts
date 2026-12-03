
import { Component, effect, inject, Input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { RegistrationService, AuthService, ProfileService } from '../../../core/services';
import { environment } from '../../../../environments/environment';
import { IconComponent } from '../../../shared/components/icon/icon';
import { StepProgressComponent } from '../../../shared/components/step-progress/step-progress';
import * as R from '../../../core/validation/reglas';
import { mensajeDe } from '../../../core/utils/errores';

@Component({
  selector: 'jobsy-step-location',
  standalone: true,
  imports: [FormsModule, IconComponent, StepProgressComponent],
  templateUrl: './paso-ubicacion.html',
  styleUrl: './paso-ubicacion.scss',
})
export class StepLocationPage {
  private registration = inject(RegistrationService);
  private auth = inject(AuthService);
  private perfil = inject(ProfileService);
  private router = inject(Router);
  /** Archivo elegido; la vista previa es local y la subida se hace al terminar. */
  private foto: File | null = null;

  readonly steps = this.registration.steps;
  readonly rol = this.registration.rol;

  readonly ciudad = signal(this.registration.draft().ciudad || 'Yopal');
  readonly barrio = signal(this.registration.draft().barrio);
  readonly fotoPreview = signal(this.registration.draft().fotoUrl);
  readonly cargando = signal(false);
  readonly error = signal('');
  
  readonly Ciudades = R.CIUDADES;

  onlife(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const invalido = R.archivo(file, R.TIPOS_IMAGEN, 5);
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    this.error.set('');
    this.foto = file;
    this.fotoPreview.set(URL.createObjectURL(file));
  }

  /** Lo escrito se guarda en el borrador al momento: retroceder o recargar no lo pierde (Jobsy_Front#94). */
  private readonly guardarAlEscribir = effect(() => this.registration.patch({ ciudad: this.ciudad(), barrio: this.barrio() }));

  back(): void {
    const anterior = this.rol() === 'empleador' ? '/registro/paso-1' : '/registro/paso-2';
    this.router.navigate([anterior]);
  }

  finish(): void {
    if (!this.barrio()) {
      this.error.set('Indica tu barrio o zona.');
      return;
    }
    const invalido = R.primero(R.ciudad(this.ciudad()), R.texto('El barrio', this.barrio(), 3, 100));
    if (invalido) {
      this.error.set(invalido);
      return;
    }

    this.registration.patch({
      ciudad: this.ciudad(),
      barrio: this.barrio(),
      // Con backend real la url es la que devuelve la subida; un blob: local
      // no le sirve a nadie mas.
      fotoUrl: environment.useMocks ? this.fotoPreview() : '',
    });

    // La cuenta ya existe (se creo al elegir el rol): aqui solo se completa el perfil.
    const { nacionalidad, genero, fechaNacimiento, documento, modalidades, experiencia, aniosExperiencia,
      especialidades, ciudad, barrio } = this.registration.draft();
    const datos = { nacionalidad, genero, fechaNacimiento, documento, ciudad, barrio,
      ...(this.rol() === 'empleado' ? { modalidades, experiencia, especialidades, ...(aniosExperiencia != null ? { aniosExperiencia } : {}) } : {}) };
    const foto = environment.useMocks ? null : this.foto;
    this.cargando.set(true);

    this.perfil
      .update(datos)
      .pipe(
        // La foto es opcional: si falla se puede subir luego desde el perfil.
        switchMap((user) =>
          // Antes el fallo se descartaba en silencio; ahora se avisa en la pantalla siguiente.
          foto ? this.perfil.uploadPhoto(foto).pipe(map(() => ({ user, fotoFallo: false })), catchError(() => of({ user, fotoFallo: true }))) : of({ user, fotoFallo: false }),
        ),
      )
      .subscribe({
        next: ({ user, fotoFallo }) => {
          this.auth.actualizarUsuario(user);
          this.registration.reset();
          this.router.navigate(['/registro/cuenta-creada'], fotoFallo ? { queryParams: { foto: 'fallo' } } : {});
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(mensajeDe(err, 'No pudimos guardar tus datos. Intenta de nuevo.'));
          this.cargando.set(false);
        },
      });
  }
}
