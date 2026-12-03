import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Campo de fecha, mes u hora de Jobsy (Front#92). Las pantallas no usan
 * `type="date|time|month"` directo: usan este componente, que fija el aspecto
 * de DESIGN.md y la accesibilidad (etiqueta, `aria-invalid`, descripción del
 * error) en un solo sitio. Por dentro sigue siendo el control nativo, que
 * trae el teclado, el lector de pantalla y el selector del sistema en móvil.
 */
@Component({
  selector: 'jobsy-campo-fecha',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CampoFechaComponent), multi: true }],
  template: `
    <input class="campo campo_fecha" [type]="tipo()" [id]="idCampo() || null" [attr.name]="nombre() || null"
      [attr.min]="min() || null" [attr.max]="max() || null" [attr.step]="paso() ?? (tipo() === 'time' ? 900 : null)"
      [required]="requerido()" [disabled]="deshabilitado()" [class.is-invalid]="invalido()"
      [attr.aria-invalid]="invalido() || null" [attr.aria-describedby]="describedby() || null"
      [attr.aria-label]="etiqueta() || null" [value]="valor()"
      (input)="cambiar($any($event.target).value)" (change)="cambiar($any($event.target).value)" (blur)="alTocar()" />
  `,
  styles: `:host { display: block; }`,
})
export class CampoFechaComponent implements ControlValueAccessor {
  readonly tipo = input<'date' | 'time' | 'month'>('date');
  readonly idCampo = input('');
  readonly nombre = input('');
  readonly min = input<string | null | undefined>('');
  readonly max = input<string | null | undefined>('');
  readonly paso = input<number | null>(null);
  readonly requerido = input(false);
  readonly invalido = input(false);
  readonly describedby = input<string | null>(null);
  /** Solo cuando no hay <label for>: por ejemplo, las franjas de disponibilidad. */
  readonly etiqueta = input('');

  readonly valor = signal('');
  readonly deshabilitado = signal(false);
  private alCambiar: (v: string) => void = () => {};
  protected alTocar: () => void = () => {};

  cambiar(v: string): void {
    if (v === this.valor()) return;
    this.valor.set(v);
    this.alCambiar(v);
  }

  writeValue(v: string | null): void { this.valor.set(v ?? ''); }
  registerOnChange(fn: (v: string) => void): void { this.alCambiar = fn; }
  registerOnTouched(fn: () => void): void { this.alTocar = fn; }
  setDisabledState(d: boolean): void { this.deshabilitado.set(d); }
}
