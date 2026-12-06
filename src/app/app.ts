import { Component, DOCUMENT, DestroyRef, afterNextRender, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AvisosComponent } from './shared/components/avisos/avisos';
import { OrigenService } from './core/services/origen.service';
import { iniciarGestosBotones } from './shared/directives/gestos';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AvisosComponent],
  template: '<router-outlet /><jobsy-avisos />',
  styleUrl: './app.scss',
})
export class App {
  constructor() {
    // Se crea al arrancar para conocer la pantalla anterior desde la primera navegación.
    inject(OrigenService);
    const doc = inject(DOCUMENT);
    const destroy = inject(DestroyRef);
    afterNextRender(() => destroy.onDestroy(iniciarGestosBotones(doc)));
  }
}
