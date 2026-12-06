import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService, LegalService } from '../../../core/services';
import { forkJoin } from 'rxjs';
import { DocumentoAceptable } from '../../../pages/legal/textos';
import { mensajeDe } from '../../../core/utils/errores';

/** Documentos que, si cambian de version, se vuelven a pedir al entrar (Front#79). */
export const REACEPTAR: DocumentoAceptable[] = ['terminos_usuarios', 'tratamiento_datos'];

/**
 * Bloquea el panel hasta que el usuario acepte la version vigente de los
 * terminos y la politica de datos. Si la consulta falla no bloquea: la
 * aceptacion original sigue en la bitacora.
 */
@Component({
  selector: 'jobsy-reaceptar-legal',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    @if (pendientes().length) {
      <div class="reaceptar" role="dialog" aria-modal="true" aria-labelledby="reaceptar-titulo">
        <form class="reaceptar__caja tarjeta" (ngSubmit)="aceptar()">
          <h2 id="reaceptar-titulo">Actualizamos nuestros documentos</h2>
          <p>Para seguir usando Jobsy, lee y acepta la versión vigente.</p>
          @if (pendientes().includes('terminos_usuarios')) {
            <label class="casilla">
              <input type="checkbox" name="terminos" [ngModel]="terminos()" (ngModelChange)="terminos.set($event)" />
              <span>Leí y acepto los <a routerLink="/legal/terminos" target="_blank">Términos y condiciones</a>.</span>
            </label>
          }
          @if (pendientes().includes('tratamiento_datos')) {
            <label class="casilla">
              <input type="checkbox" name="datos" [ngModel]="datos()" (ngModelChange)="datos.set($event)" />
              <span>Autorizo el tratamiento de mis datos según la <a routerLink="/legal/privacidad" target="_blank">Política de tratamiento de datos</a>.</span>
            </label>
          }
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button type="submit" class="boton_principal" [disabled]="!completas() || enviando()">Aceptar y continuar</button>
          <button type="button" class="boton_simple" (click)="salir()">Cerrar sesión</button>
        </form>
      </div>
    }
  `,
  styles: `
    @use 'variables' as v;
    .reaceptar { position: fixed; inset: 0; z-index: v.$z-modal; display: grid; place-items: center; background: rgb(0 0 0 / 0.5); padding: 1rem; }
    .reaceptar__caja { display: grid; gap: 0.75rem; max-width: 32rem; padding: v.$space-5; }
  `,
})
export class ReaceptarLegalComponent {
  private legal = inject(LegalService);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly pendientes = signal<DocumentoAceptable[]>([]);
  /** Versiones vigentes según el MID: se acepta exactamente esa (Front#128). */
  private vigentes: Record<string, string> = {};
  readonly terminos = signal(false);
  readonly datos = signal(false);
  readonly enviando = signal(false);
  readonly error = signal('');

  constructor() {
    if (!this.auth.isLoggedIn()) return;
    forkJoin([this.legal.versiones(), this.legal.misAceptaciones()]).subscribe({
      next: ([vig, v]) => {
        this.vigentes = Object.fromEntries(vig.map((x) => [x.documento, x.version]));
        this.pendientes.set(REACEPTAR.filter((d) => this.vigentes[d] && v[d] !== this.vigentes[d]));
      },
      error: () => undefined,
    });
  }

  completas(): boolean {
    const p = this.pendientes();
    return (!p.includes('terminos_usuarios') || this.terminos()) && (!p.includes('tratamiento_datos') || this.datos());
  }

  aceptar(): void {
    if (!this.completas()) return;
    this.enviando.set(true);
    this.error.set('');
    this.legal.aceptar(this.pendientes().map((documento) => ({ documento, version: this.vigentes[documento] }))).subscribe({
      next: () => { this.enviando.set(false); this.pendientes.set([]); },
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos registrar tu aceptación. Intenta de nuevo.'));
      },
    });
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
