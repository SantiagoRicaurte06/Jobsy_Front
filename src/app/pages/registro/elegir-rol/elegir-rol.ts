
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { switchMap } from 'rxjs/operators';
import { AuthService, RegistrationService } from '../../../core/services';
import { UserRole } from '../../../core/models';
import { IconComponent } from '../../../shared/components/icon/icon';
import { mensajeDe } from '../../../core/utils/errores';

@Component({
  selector: 'jobsy-select-role',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './elegir-rol.html',
  styleUrl: './elegir-rol.scss',
})
export class SelectRolePage {
  private registration = inject(RegistrationService);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly selected = signal<UserRole | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');

  readonly roles: { value: UserRole; icon: string; title: string; text: string; perks: string[] }[] = [
    {
      value: 'empleado',
      icon: 'sparkles',
      title: 'Busco trabajo',
      text: 'Soy profesional del hogar y quiero recibir ofertas.',
      perks: ['Perfil verificado', 'Postulaciones ilimitadas', 'Hoja de vida en línea'],
    },
    {
      value: 'empleador',
      icon: 'house',
      title: 'Busco empleado',
      text: 'Necesito contratar personal para mi hogar.',
      perks: ['Publicar ofertas', 'Perfiles verificados', 'Agendar horarios'],
    },
  ];

  select(rol: UserRole): void {
    this.selected.set(rol);
  }

  /**
   * Crea la cuenta con los datos basicos y entra. Los pasos siguientes
   * completan el perfil y se pueden dejar para despues.
   */
  continue(): void {
    if (!this.selected() || this.cargando()) return;
    this.registration.patch({ rol: this.selected() });
    const draft = this.registration.draft();
    if (!draft.email || !draft.password) {
      // Se recargo la pagina y el borrador de crear-cuenta se perdio.
      this.router.navigate(['/registro/crear-cuenta']);
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    this.auth
      .register(draft)
      .pipe(switchMap(() => this.auth.login({ usuario: draft.email, password: draft.password })))
      .subscribe({
        next: () => {
          // La contrasena ya no hace falta en memoria.
          this.registration.patch({ password: '' });
          this.router.navigate(['/registro/checklist']);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(mensajeDe(err, 'No pudimos crear tu cuenta. Intenta de nuevo.'));
          this.cargando.set(false);
        },
      });
  }
}
