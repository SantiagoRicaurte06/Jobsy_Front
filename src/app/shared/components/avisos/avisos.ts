import { Component, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { AvisosService } from '../../../core/services/avisos.service';

/**
 * Contenedor único de avisos (Front#127). Las regiones vivas existen desde el
 * arranque, así el lector de pantalla anuncia cada aviso una vez al llegar;
 * los errores van en la región asertiva.
 */
@Component({
  selector: 'jobsy-avisos',
  standalone: true,
  template: `
    <div class="avisos" aria-live="polite" aria-relevant="additions">
      @for (a of servicio.avisos(); track a.id) {
        @if (a.tipo !== 'error') { <ng-container *ngTemplateOutlet="tarjeta; context: { $implicit: a }" /> }
      }
    </div>
    <div class="avisos avisos--errores" role="alert" aria-relevant="additions">
      @for (a of servicio.avisos(); track a.id) {
        @if (a.tipo === 'error') { <ng-container *ngTemplateOutlet="tarjeta; context: { $implicit: a }" /> }
      }
    </div>
    <ng-template #tarjeta let-a>
      <p class="aviso" [class]="'aviso aviso--' + a.tipo">
        <span>{{ a.texto }}</span>
        <button type="button" class="aviso__cerrar" aria-label="Cerrar aviso" (click)="servicio.cerrar(a.id)">×</button>
      </p>
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
  styleUrl: './avisos.scss',
})
export class AvisosComponent {
  readonly servicio = inject(AvisosService);
}
