import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services';
import { IconComponent } from '../../../shared/components/icon/icon';
import { mensajeDe } from '../../../core/utils/errores';

/**
 * Dos pasos en una pantalla: sin token pide el correo; con ?token= (el enlace
 * del correo) pide la contrasena nueva.
 */
import { CoincideComponent } from '../../../shared/components/coincide/coincide';

@Component({
  selector: 'jobsy-forgot-password',
  standalone: true,
  imports: [CoincideComponent, IconComponent, FormsModule, RouterLink],
  templateUrl: './recuperar.html',
  styleUrl: './recuperar.scss',
})
export class ForgotPasswordPage {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  readonly email = signal('');
  readonly password = signal('');
  readonly confirmacion = signal('');
  readonly error = signal('');
  readonly cargando = signal(false);

  submit(): void {
    if (!this.email()) return;

    this.cargando.set(true);
    this.auth.requestPasswordReset(this.email()).subscribe({
      next: () => this.router.navigate(['/auth/correo-enviado'], { queryParams: { email: this.email() } }),
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos enviar el enlace. Intenta más tarde.'));
      },
    });
  }

  restablecer(): void {
    this.error.set('');
    if (this.password() !== this.confirmacion()) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.cargando.set(true);
    this.auth.resetPassword(this.token!, this.password()).subscribe({
      next: () => this.router.navigate(['/auth/login'], { queryParams: { motivo: 'restablecida' } }),
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos cambiar la contraseña. Intenta más tarde.'));
      },
    });
  }
}
