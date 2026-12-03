import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../../../core/services/api.service';
import { environment } from '../../../../environments/environment';
import { mensajeDe } from '../../../core/utils/errores';

/**
 * Banco de pruebas del PSE simulado (MID#32). La pasarela de demostración no
 * tiene portal real: aquí se aprueba o rechaza el pago como lo haría el banco.
 * Solo funciona con la pasarela simulada y para el dueño del pago.
 */
@Component({
  selector: 'jobsy-banco-demo',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="tarjeta" style="max-width: 32rem; margin: 2rem auto; padding: 1.5rem;">
      <h1>Banco de pruebas (PSE)</h1>
      <p class="pildora_aviso">Modo demostración: no se mueve dinero real.</p>
      @if (resultado(); as r) {
        <p role="status" [class]="r.estado === 'aprobado' ? 'pildora_exito' : 'pildora_error'">{{ r.mensaje }}</p>
        <p>
          <a routerLink="/app/pedidos" class="boton_simple boton_chico">Ver mis pedidos</a>
          <a routerLink="/app/metodos-pago" class="boton_simple boton_chico">Ver mi saldo</a>
        </p>
      } @else if (pago) {
        <p>Autoriza o rechaza el pago <strong>#{{ pago }}</strong>.</p>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button type="button" class="boton_principal" [disabled]="enviando()" (click)="resolver(true)">Aprobar pago</button>
        <button type="button" class="boton_simple" [disabled]="enviando()" (click)="resolver(false)">Rechazar pago</button>
      } @else {
        <p class="error" role="alert">Falta el pago a autorizar.</p>
      }
    </section>
  `,
})
export class BancoDemoPage {
  private api = inject(ApiService);
  readonly pago = inject(ActivatedRoute).snapshot.queryParamMap.get('pago');
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly resultado = signal<{ estado: string; mensaje: string } | null>(null);

  resolver(aprobado: boolean): void {
    if (!this.pago || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');
    this.api.post<{ estado: string; mensaje: string }>(`${environment.endpoints.tienda}/pagos/${this.pago}/demo`, { aprobado }).subscribe({
      next: (r) => this.resultado.set({ estado: r.estado, mensaje: aprobado ? 'Pago aprobado. Ya quedó registrado.' : 'Pago rechazado.' }),
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos resolver el pago.'));
      },
    });
  }
}
