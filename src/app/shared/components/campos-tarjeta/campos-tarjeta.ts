import { Component, computed, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formatearNumero, formatearVencimiento, franquicia, largoCvv, NOMBRE_FRANQUICIA } from '../../../core/validation/tarjeta';

/**
 * Campos de tarjeta compartidos por el checkout y la recarga de saldo
 * (Jobsy_Front#90): agrupa el numero segun la franquicia y la muestra, ajusta
 * el CVV, autoformatea MM/AA y pinta el error de cada campo debajo de el.
 * Nada de esto sale del navegador salvo titular y ultimos 4 digitos.
 */
@Component({
  selector: 'jobsy-campos-tarjeta',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="grupo_campo">
      <label class="etiqueta" [for]="prefijo() + 'numero'">Número de tarjeta
        @if (nombreFranquicia(); as f) { <span class="pildora_info">{{ f }}</span> }
      </label>
      <input [id]="prefijo() + 'numero'" type="text" class="campo" placeholder="0000 0000 0000 0000"
        inputmode="numeric" autocomplete="cc-number" [attr.maxlength]="franquicia() === 'amex' ? 17 : 23"
        [attr.aria-invalid]="!!errores()['numero']" [attr.aria-describedby]="errores()['numero'] ? prefijo() + 'e-numero' : null"
        [ngModel]="numero()" (ngModelChange)="numero.set(formatoNumero($event))" [name]="prefijo() + 'numero'" />
      @if (errores()['numero']; as e) { <p class="error" [id]="prefijo() + 'e-numero'">{{ e }}</p> }
    </div>

    <div class="grupo_campo">
      <label class="etiqueta" [for]="prefijo() + 'titular'">Nombre del titular</label>
      <input [id]="prefijo() + 'titular'" type="text" class="campo" placeholder="Como aparece en la tarjeta" maxlength="60" autocomplete="cc-name"
        [attr.aria-invalid]="!!errores()['titular']" [attr.aria-describedby]="errores()['titular'] ? prefijo() + 'e-titular' : null"
        [ngModel]="titular()" (ngModelChange)="titular.set($event)" [name]="prefijo() + 'titular'" />
      @if (errores()['titular']; as e) { <p class="error" [id]="prefijo() + 'e-titular'">{{ e }}</p> }
    </div>

    <div class="fila_campos_tarjeta">
      <div class="grupo_campo">
        <label class="etiqueta" [for]="prefijo() + 'vencimiento'">Vencimiento</label>
        <input [id]="prefijo() + 'vencimiento'" type="text" class="campo" placeholder="MM/AA" maxlength="5" inputmode="numeric" autocomplete="cc-exp"
          [attr.aria-invalid]="!!errores()['vencimiento']" [attr.aria-describedby]="errores()['vencimiento'] ? prefijo() + 'e-vencimiento' : null"
          [ngModel]="vencimiento()" (ngModelChange)="vencimiento.set(formatoVencimiento($event))" [name]="prefijo() + 'vencimiento'" />
        @if (errores()['vencimiento']; as e) { <p class="error" [id]="prefijo() + 'e-vencimiento'">{{ e }}</p> }
      </div>
      <div class="grupo_campo">
        <label class="etiqueta" [for]="prefijo() + 'cvv'">CVV</label>
        <input [id]="prefijo() + 'cvv'" type="text" class="campo" [placeholder]="largoCvv() === 4 ? '1234' : '123'" inputmode="numeric"
          autocomplete="cc-csc" [attr.maxlength]="largoCvv()"
          [attr.aria-invalid]="!!errores()['cvv']" [attr.aria-describedby]="errores()['cvv'] ? prefijo() + 'e-cvv' : null"
          [ngModel]="cvv()" (ngModelChange)="cvv.set($event)" [name]="prefijo() + 'cvv'" />
        @if (errores()['cvv']; as e) { <p class="error" [id]="prefijo() + 'e-cvv'">{{ e }}</p> }
      </div>
    </div>
  `,
  styles: [`.fila_campos_tarjeta { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }`],
})
export class CamposTarjetaComponent {
  readonly numero = model('');
  readonly titular = model('');
  readonly vencimiento = model('');
  readonly cvv = model('');
  /** Errores por campo (numero, titular, vencimiento, cvv). */
  readonly errores = input<Record<string, string>>({});
  /** Prefijo de ids para tener dos formularios en la misma pagina. */
  readonly prefijo = input('');

  readonly franquicia = computed(() => franquicia(this.numero()));
  readonly nombreFranquicia = computed(() => { const f = this.franquicia(); return f ? NOMBRE_FRANQUICIA[f] : null; });
  readonly largoCvv = computed(() => largoCvv(this.franquicia()));

  readonly formatoNumero = formatearNumero;
  readonly formatoVencimiento = formatearVencimiento;
}
