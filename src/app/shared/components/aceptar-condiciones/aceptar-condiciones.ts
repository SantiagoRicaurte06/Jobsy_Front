import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DeliveryService } from '../../../core/services';

/**
 * Casilla de Condiciones de compra, justo antes del boton de pagar de cada
 * metodo (Jobsy_Front#90). Antes estaba en el paso de entrega, lejos del pago.
 */
@Component({
  selector: 'jobsy-aceptar-condiciones',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <label class="casilla">
      <input type="checkbox" [ngModel]="entrega.aceptaCondiciones()"
        (ngModelChange)="entrega.aceptaCondiciones.set($event)" name="aceptaCondiciones" />
      <span>Leí y acepto las <a routerLink="/legal/condiciones-compra" target="_blank">Condiciones de compra</a>,
      incluido el derecho de retracto.</span>
    </label>
  `,
})
export class AceptarCondicionesComponent {
  readonly entrega = inject(DeliveryService);
}
