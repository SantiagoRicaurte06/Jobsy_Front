import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services';
import { mensajeDe } from '../../../core/utils/errores';

/**
 * Verificacion en dos pasos por codigo al correo (Front#110, MID). Activar
 * se confirma con un codigo y entrega codigos de recuperacion que solo se
 * muestran una vez; desactivar pide la contrasena. Ambos cierran las demas
 * sesiones (el servidor devuelve una nueva para este equipo).
 */
@Component({
  selector: 'jobsy-doble-factor',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './doble-factor.html',
})
export class DobleFactorComponent {
  private auth = inject(AuthService);

  readonly activo = signal<boolean | null>(null);
  readonly restantes = signal(0);
  readonly desafio = signal('');
  readonly codigo = signal('');
  readonly password = signal('');
  readonly desactivando = signal(false);
  readonly codigos = signal<string[]>([]);
  readonly ocupado = signal(false);
  readonly error = signal('');

  constructor() {
    this.auth.estadoDobleFactor().subscribe({
      next: (e) => { this.activo.set(e.activo); this.restantes.set(e.codigosRestantes); },
      error: () => this.activo.set(false),
    });
  }

  empezar(): void {
    this.correr(this.auth.activarDobleFactor(), (r) => this.desafio.set(r.desafio));
  }

  confirmar(): void {
    if (!this.codigo().trim()) {
      this.error.set('Escribe el código que te enviamos.');
      return;
    }
    this.correr(this.auth.confirmarDobleFactor(this.desafio(), this.codigo().trim()), (r) => {
      this.codigos.set(r.codigosRecuperacion);
      this.restantes.set(r.codigosRecuperacion.length);
      this.activo.set(true);
      this.desafio.set('');
      this.codigo.set('');
    });
  }

  desactivar(): void {
    if (!this.password()) {
      this.error.set('Escribe tu contraseña para desactivarla.');
      return;
    }
    this.correr(this.auth.desactivarDobleFactor(this.password()), () => {
      this.activo.set(false);
      this.desactivando.set(false);
      this.password.set('');
      this.codigos.set([]);
    });
  }

  private correr<T>(obs: import('rxjs').Observable<T>, ok: (r: T) => void): void {
    this.ocupado.set(true);
    this.error.set('');
    obs.subscribe({
      next: (r) => { this.ocupado.set(false); ok(r); },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        this.error.set(mensajeDe(e, 'No pudimos completar la operación.'));
      },
    });
  }
}
