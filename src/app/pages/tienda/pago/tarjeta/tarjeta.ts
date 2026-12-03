import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CamposTarjetaComponent } from '../../../../shared/components/campos-tarjeta/campos-tarjeta';
import { AceptarCondicionesComponent } from '../../../../shared/components/aceptar-condiciones/aceptar-condiciones';
import { CheckoutBase } from '../checkout-base';
import { soloDigitos, validarTarjeta } from '../../../../core/validation/tarjeta';
import { enfocarPrimerError } from '../../../../core/utils/errores';
import { CopPipe } from '../../../../shared/pipes';
import { AvisoDemoComponent } from '../../../../shared/components/aviso-demo/aviso-demo';

/**
 * Pago con tarjeta. Cuotas y «guardar tarjeta» se retiraron (Jobsy_Front#90):
 * la pasarela no los recibia y no habia donde guardarla.
 */
@Component({
  selector: 'jobsy-card',
  standalone: true,
  imports: [AvisoDemoComponent, FormsModule, CopPipe, CamposTarjetaComponent, AceptarCondicionesComponent],
  templateUrl: './tarjeta.html',
  styleUrl: './tarjeta.scss',
})
export class CardPage extends CheckoutBase {
  readonly numero = signal('');
  readonly titular = signal('');
  readonly vencimiento = signal('');
  readonly cvv = signal('');
  readonly errores = signal<Record<string, string>>({});

  pagar(): void {
    const e = validarTarjeta({ numero: this.numero(), titular: this.titular(), vencimiento: this.vencimiento(), cvv: this.cvv() });
    this.errores.set(e);
    if (Object.keys(e).length) {
      this.error.set('Revisa los datos de la tarjeta.');
      enfocarPrimerError(e);
      return;
    }
    this.error.set('');
    // Del numero solo salen los cuatro ultimos digitos: el resto no viaja.
    this.pagarCon('tarjeta', { titular: this.titular().trim(), ultimos4: soloDigitos(this.numero()).slice(-4) });
  }
}
