import { Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon';

export type ContextoDemo = 'tarjeta' | 'pse' | 'saldo' | 'recarga' | 'plan' | 'resultado';

/**
 * Aviso de modo demostracion en los flujos de pago (Front#75): antes de
 * confirmar dice que no hay dinero real y da los datos de prueba de la
 * pasarela simulada del MID (services/pasarela.go); en el resultado recuerda
 * que el pago fue ficticio.
 */
@Component({
  selector: 'jobsy-aviso-demo',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="aviso-demo" role="note">
      <jobsy-icon name="triangle-alert" />
      <div>
        <strong>Modo demostración: no se cobra dinero real.</strong>
        <p>{{ texto() }}</p>
      </div>
    </div>
  `,
  styleUrl: './aviso-demo.scss',
})
export class AvisoDemoComponent {
  readonly contexto = input.required<ContextoDemo>();

  readonly texto = computed(() => TEXTOS[this.contexto()]);
}

const TEXTOS: Record<ContextoDemo, string> = {
  tarjeta: 'No uses una tarjeta real. Prueba con cualquier número válido, por ejemplo 4242 4242 4242 4242: se aprueba. Si termina en 0000 (4000 0010 0000 0000) se rechaza por fondos insuficientes.',
  pse: 'No entrarás a tu banco: te llevamos a un banco de prueba donde eliges aprobar o rechazar. Mientras decides, el pago queda pendiente.',
  saldo: 'El saldo Jobsy de esta demo es ficticio: se descuenta al instante y se devuelve si el pedido se cancela o se reembolsa.',
  recarga: 'La recarga pasa por un PSE de prueba: no sale dinero de ninguna cuenta.',
  plan: 'El cobro del plan es ficticio y siempre se aprueba. La renovación mensual también es de demostración.',
  resultado: 'Este pago fue de demostración. Si se reembolsa, el administrador lo marca así sin mover dinero.',
};
