import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services';
import { mensajeDe } from '../../../core/utils/errores';

/**
 * Aviso persistente mientras la cuenta no verifica su correo (MID#78): pide
 * el código de 6 dígitos que se envió al registrarse y permite reenviarlo.
 * Sin verificar se puede completar el perfil, pero no postularse, publicar,
 * contratar, comprar, reseñar ni subir documentos.
 */
@Component({
  selector: 'jobsy-verificar-correo',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './verificar-correo.html',
  styleUrl: './verificar-correo.scss',
})
export class VerificarCorreoComponent {
  private auth = inject(AuthService);

  /** Solo con `false` explícito: una sesión vieja sin el dato no muestra nada; el servidor igual lo exige. */
  readonly pendiente = computed(() => this.auth.user()?.correoVerificado === false);
  readonly correo = computed(() => this.auth.user()?.email ?? '');
  readonly codigo = signal('');
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');

  confirmar(): void {
    const c = this.codigo().trim();
    if (!/^\d{6}$/.test(c)) {
      this.error.set('Escribe los 6 dígitos del código.');
      return;
    }
    this.error.set('');
    this.ocupado.set(true);
    this.auth.confirmarCorreo(c).subscribe({
      next: () => {
        this.ocupado.set(false);
        const u = this.auth.user();
        if (u) this.auth.actualizarUsuario({ ...u, correoVerificado: true });
      },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        this.error.set(mensajeDe(e, 'No pudimos verificar el código.'));
      },
    });
  }

  reenviar(): void {
    this.error.set('');
    this.aviso.set('');
    this.ocupado.set(true);
    this.auth.enviarCodigoCorreo().subscribe({
      next: () => {
        this.ocupado.set(false);
        this.aviso.set(`Te enviamos un código nuevo a ${this.correo()}. El anterior ya no sirve.`);
      },
      error: (e: HttpErrorResponse) => {
        this.ocupado.set(false);
        this.error.set(mensajeDe(e, 'No pudimos enviar el código.'));
      },
    });
  }
}
