import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmpleadorResumen } from '../../../core/models';

/** Foto y nombre de quien publicó la oferta; enlaza a su perfil si es público (MID#83). */
@Component({
  selector: 'jobsy-empleador-chip',
  standalone: true,
  imports: [RouterLink],
  template: `
    @let e = empleador();
    <span class="empleador_chip">
      @if (e.fotoUrl) { <img [src]="e.fotoUrl" alt="" loading="lazy" /> }
      @else { <span class="inicial" aria-hidden="true">{{ e.nombre.charAt(0) }}</span> }
      <span>Publicada por
        @if (e.perfilPublico) { <a [routerLink]="['/empleadores', e.id]">{{ e.nombre }}</a> }
        @else { {{ e.nombre }} }
      </span>
    </span>
  `,
  styles: `
    .empleador_chip { display: inline-flex; align-items: center; gap: .5rem; font-size: .875rem; }
    img, .inicial { width: 1.75rem; height: 1.75rem; border-radius: 50%; object-fit: cover; }
    .inicial { display: grid; place-items: center; background: #E7EFFC; font-weight: 600; }
  `,
})
export class EmpleadorChipComponent {
  readonly empleador = input.required<EmpleadorResumen>();
}
