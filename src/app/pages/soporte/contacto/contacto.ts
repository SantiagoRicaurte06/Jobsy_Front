import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { IconComponent } from '../../../shared/components/icon/icon';
import { AuthService, ReportService } from '../../../core/services';
import { environment } from '../../../../environments/environment';
import * as R from '../../../core/validation/reglas';
import { CANALES_SOPORTE } from '../canales';
import { mensajeDe } from '../../../core/utils/errores';

/** Tipo de reporte de Soporte_API segun el motivo elegido en el formulario. */
const TIPO_POR_MOTIVO: Record<string, string> = {
  'Soporte técnico': 'tecnico',
  'Pagos y facturación': 'pago',
  'Reportar un perfil': 'usuario',
  'Alianzas y prensa': 'sugerencia',
  Otro: 'sugerencia',
};

/** Formulario de contacto general (no requiere sesion iniciada). */
@Component({
  selector: 'jobsy-contacto',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  templateUrl: './contacto.html',
  styleUrl: './contacto.scss',
})
export class ContactPage {
  readonly canales = CANALES_SOPORTE;

  readonly motivos = ['Soporte técnico', 'Pagos y facturación', 'Reportar un perfil', 'Alianzas y prensa', 'Otro'];

  readonly nombre = signal('');
  readonly correo = signal('');
  readonly motivo = signal(this.motivos[0]);
  readonly mensaje = signal('');
  readonly enviando = signal(false);
  readonly enviado = signal(false);
  /** Con sesion el mensaje queda como reporte; sin sesion sale por correo a soporte. */
  readonly comoReporte = signal(false);
  readonly error = signal('');
  /** Campo trampa: invisible para personas; si llega lleno es un bot (MID#77). */
  readonly sitio = signal('');
  private abierto = Date.now();

  private auth = inject(AuthService);
  private reportes = inject(ReportService);

  enviar(): void {
    const invalido = R.primero(
      R.texto('El nombre', this.nombre(), 2, 120),
      R.correo(this.correo()),
      R.texto('El mensaje', this.mensaje(), 10, 2000),
    );
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    this.error.set('');

    if (environment.useMocks) {
      this.enviando.set(true);
      setTimeout(() => this.listo(false), 700);
      return;
    }
    this.enviando.set(true);
    const fallo = (err: HttpErrorResponse) => {
      this.error.set(mensajeDe(err, 'No pudimos enviar el mensaje. Intenta de nuevo.'));
      this.enviando.set(false);
    };

    // Con sesion, el mensaje entra como reporte de soporte y se sigue desde el
    // Centro de reportes. Sin sesion el MID lo manda por correo a soporte.
    // Solo se confirma cuando el servidor responde bien.
    if (this.auth.user()) {
      this.reportes
        .create({
          tipo: TIPO_POR_MOTIVO[this.motivo()] ?? 'tecnico',
          asunto: this.motivo(),
          descripcion: `${this.mensaje()}\n\nContacto: ${this.nombre()} <${this.correo()}>`,
        })
        .subscribe({ next: () => this.listo(true), error: fallo });
      return;
    }

    this.reportes
      .contactar({
        nombre: this.nombre(), correo: this.correo(), motivo: this.motivo(), mensaje: this.mensaje(),
        sitio: this.sitio(), abiertoMs: Date.now() - this.abierto,
      })
      .subscribe({ next: () => this.listo(false), error: fallo });
  }

  private listo(comoReporte: boolean): void {
    this.comoReporte.set(comoReporte);
    this.enviando.set(false);
    this.enviado.set(true);
    this.nombre.set('');
    this.correo.set('');
    this.mensaje.set('');
    this.motivo.set(this.motivos[0]);
  }
}
