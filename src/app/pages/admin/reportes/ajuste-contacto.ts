import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ReportService } from '../../../core/services';
import { mensajeDe } from '../../../core/utils/errores';

/** Correo que recibe el formulario público «Escríbenos» (MID#77). */
@Component({
  selector: 'jobsy-ajuste-contacto',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="tarjeta ajuste_contacto" (ngSubmit)="guardar()">
      <label class="etiqueta" for="destino_contacto">Correo que recibe «Escríbenos»</label>
      <div class="fila_ajuste_contacto">
        <input id="destino_contacto" type="email" class="campo" name="correo" maxlength="150" required
          [ngModel]="correo()" (ngModelChange)="correo.set($event)" placeholder="soporte@empresa.co" />
        <button type="submit" class="boton_principal" [disabled]="guardando() || !correo()">
          {{ guardando() ? 'Enviando prueba...' : 'Probar y guardar' }}
        </button>
      </div>
      <p class="texto_mini texto_gris">Antes de guardar se envía un correo de prueba a esa dirección.</p>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (aviso()) { <p class="texto_mini" role="status">{{ aviso() }}</p> }
    </form>
  `,
  styles: `
    .ajuste_contacto { display: grid; gap: .5rem; padding: 1rem; margin-bottom: 1rem; }
    .fila_ajuste_contacto { display: flex; gap: .5rem; flex-wrap: wrap; }
    .fila_ajuste_contacto .campo { flex: 1 1 16rem; }
  `,
})
export class AjusteContactoComponent implements OnInit {
  private reportes = inject(ReportService);
  readonly correo = signal('');
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');

  ngOnInit(): void {
    this.reportes.destinoContacto().subscribe({
      next: (r) => {
        this.correo.set(r.correo);
        if (!r.correo) this.aviso.set('Sin configurar: el formulario responde «no disponible» hasta que se defina.');
      },
      error: (e: HttpErrorResponse) => this.error.set(mensajeDe(e)),
    });
  }

  guardar(): void {
    this.error.set('');
    this.aviso.set('');
    this.guardando.set(true);
    this.reportes.fijarDestinoContacto(this.correo().trim(), true).subscribe({
      next: (r) => {
        this.guardando.set(false);
        this.correo.set(r.correo);
        this.aviso.set('Guardado. Revisa la bandeja de ese correo: llegó un mensaje de prueba.');
      },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        this.error.set(mensajeDe(e, 'No se pudo guardar el correo.'));
      },
    });
  }
}
