import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services';
import { IconComponent } from '../../../shared/components/icon/icon';
import { mensajeDe } from '../../../core/utils/errores';

/**
 * Confirmacion tras pedir el enlace. El MID responde igual exista o no la
 * cuenta, asi que el texto no afirma que hubo entrega (Front#73).
 * «Enviar de nuevo» reenvia al mismo correo sin volver al formulario.
 */
@Component({
  selector: 'jobsy-email-sent',
  standalone: true,
  imports: [IconComponent, RouterLink],
  templateUrl: './correo-enviado.html',
  styleUrl: './correo-enviado.scss',
})
export class EmailSentPage {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);

  readonly email = this.route.snapshot.queryParamMap.get('email') ?? '';
  readonly reenviando = signal(false);
  readonly aviso = signal('');
  readonly error = signal('');

  reenviar(): void {
    if (!this.email || this.reenviando()) return;
    this.reenviando.set(true);
    this.aviso.set('');
    this.error.set('');
    this.auth.requestPasswordReset(this.email).subscribe({
      next: () => {
        this.reenviando.set(false);
        this.aviso.set('Si hay una cuenta con ese correo, te enviamos un enlace nuevo. Solo se envía uno cada 2 minutos.');
      },
      error: (e: HttpErrorResponse) => {
        this.reenviando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos reenviar el enlace. Intenta más tarde.'));
      },
    });
  }
}
