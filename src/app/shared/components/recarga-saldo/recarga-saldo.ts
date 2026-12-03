import { Component, inject, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { WalletService } from '../../../core/services';
import { IconComponent } from '../icon/icon';
import { CamposTarjetaComponent } from '../campos-tarjeta/campos-tarjeta';
import { mensajeDe } from '../../../core/utils/errores';
import { soloDigitos, validarTarjeta } from '../../../core/validation/tarjeta';
import { AvisoDemoComponent } from '../aviso-demo/aviso-demo';

const MIN = 10000;
const MAX = 2000000;

/** Bancos de PSE (los mismos del checkout; sin billeteras, Jobsy_Front#91). */
export const BANCOS_PSE = [
  'Bancolombia', 'Banco de Bogotá', 'Davivienda', 'BBVA Colombia',
  'Banco de Occidente', 'Banco Popular', 'Scotiabank Colpatria', 'Banco Caja Social', 'Banco AV Villas',
];

/**
 * Recarga del saldo Jobsy con tarjeta (se abona al momento) o PSE (se abona
 * cuando el banco confirma). Usa los mismos campos y reglas de tarjeta que el
 * checkout (Jobsy_Front#90). Emite `recargado` al aprobarse con tarjeta.
 */
@Component({
  selector: 'jobsy-recarga-saldo',
  standalone: true,
  imports: [AvisoDemoComponent, IconComponent, FormsModule, CamposTarjetaComponent],
  templateUrl: './recarga-saldo.html',
  styleUrl: './recarga-saldo.scss',
})
export class RecargaSaldoComponent {
  private wallet = inject(WalletService);

  readonly recargado = output<number>();
  readonly cancelar = output<void>();

  readonly montos = [20000, 50000, 100000, 200000];
  readonly bancos = BANCOS_PSE;
  readonly monto = signal(50000);
  readonly metodo = signal<'tarjeta' | 'pse'>('tarjeta');
  readonly titular = signal('');
  readonly numero = signal('');
  readonly venc = signal('');
  readonly cvv = signal('');
  readonly banco = signal('');
  readonly errores = signal<Record<string, string>>({});
  readonly enviando = signal(false);
  readonly error = signal('');
  /** Se reutiliza en reintentos tras un fallo; el servidor no cobra dos veces. */
  private clave = crypto.randomUUID();

  private invalidos(): Record<string, string> {
    const e: Record<string, string> = {};
    if (this.monto() < MIN || this.monto() > MAX) e['monto'] = 'La recarga debe estar entre $10.000 y $2.000.000.';
    if (this.metodo() === 'pse') {
      if (!this.banco()) e['banco'] = 'Elige tu banco.';
      return e;
    }
    return { ...e, ...validarTarjeta({ numero: this.numero(), titular: this.titular(), vencimiento: this.venc(), cvv: this.cvv() }) };
  }

  recargar(event: Event): void {
    event.preventDefault();
    const e = this.invalidos();
    this.errores.set(e);
    if (Object.keys(e).length) {
      this.error.set('Revisa los datos de la recarga.');
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    const datos = this.metodo() === 'pse'
      ? { metodoPago: 'pse', banco: this.banco() }
      : { metodoPago: 'tarjeta', titular: this.titular().trim(), ultimos4: soloDigitos(this.numero()).slice(-4) };
    this.wallet.recargar(this.monto(), datos, this.clave).subscribe({
      next: (r) => {
        this.enviando.set(false);
        this.clave = crypto.randomUUID();
        // PSE: el saldo se abona cuando el banco confirma.
        if (r.urlRedireccion) {
          window.location.href = r.urlRedireccion;
          return;
        }
        if (r.estado !== 'aprobado') {
          this.error.set(r.mensaje || 'El banco no aprobó la recarga.');
          return;
        }
        this.recargado.emit(this.monto());
      },
      error: (err: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(mensajeDe(err, 'No pudimos recargar tu saldo.'));
      },
    });
  }
}
