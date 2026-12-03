import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

/** Autorizaciones de la seccion 5 de la politica de datos que se piden en el momento de uso (Front#79). */
export type AutorizacionPuntual = 'autorizacion_perfil' | 'uso_imagen';

const TEXTOS: Record<AutorizacionPuntual, string> = {
  autorizacion_perfil: 'Autorizo a Jobsy a revisar este documento y mi hoja de vida para verificar y publicar mi perfil, según la',
  uso_imagen: '(Opcional) Autorizo a Jobsy a usar esta foto en testimonios y material de la plataforma, según la',
};

/** Casilla sin marcar, separada y con enlace a la politica (art. 2.2.2.25.2.4 Decreto 1074 de 2015). */
@Component({
  selector: 'jobsy-casilla-legal',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <label class="casilla">
      <input type="checkbox" [name]="documento()" [ngModel]="marcada()" (ngModelChange)="marcada.set($event)" />
      <span>{{ texto() }} <a routerLink="/legal/privacidad" target="_blank">Política de tratamiento de datos</a>.</span>
    </label>
  `,
})
export class CasillaLegalComponent {
  readonly documento = input.required<AutorizacionPuntual>();
  readonly marcada = model(false);
  protected texto = () => TEXTOS[this.documento()];
}
