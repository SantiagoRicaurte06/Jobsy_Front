import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CheckoutBase } from '../checkout-base';
import * as R from '../../../../core/validation/reglas';

import { CopPipe } from '../../../../shared/pipes';
import { AceptarCondicionesComponent } from '../../../../shared/components/aceptar-condiciones/aceptar-condiciones';
import { enfocarPrimerError } from '../../../../core/utils/errores';
import { AvisoDemoComponent } from '../../../../shared/components/aviso-demo/aviso-demo';

@Component({
  selector: 'jobsy-pse',
  standalone: true,
  imports: [AvisoDemoComponent, FormsModule, CopPipe, AceptarCondicionesComponent],
  templateUrl: './pse.html',
  styleUrl: './pse.scss',
})
export class PsePage extends CheckoutBase {
  readonly banco = signal('');
  readonly tipoPersona = signal<'natural' | 'juridica'>('natural');
  readonly tipoDocumento = signal('CC');
  readonly tipoCuenta = signal<'ahorros' | 'corriente'>('ahorros');
  readonly documento = signal('');
  readonly email = signal('');
  readonly errores = signal<Record<string, string>>({});

  /** Solo bancos: las billeteras (Nequi, Daviplata) no van por PSE (Jobsy_Front#91). */
  readonly bancos = [
    'Bancolombia', 'Banco de Bogotá', 'Davivienda', 'BBVA Colombia',
    'Banco de Occidente', 'Banco Popular', 'Scotiabank Colpatria', 'Banco Caja Social', 'Banco AV Villas',
  ];

  /** Documentos segun el tipo de persona: la juridica solo tiene NIT. */
  documentos(): { valor: string; texto: string }[] {
    return this.tipoPersona() === 'juridica'
      ? [{ valor: 'NIT', texto: 'NIT' }]
      : [{ valor: 'CC', texto: 'Cédula de ciudadanía' }, { valor: 'CE', texto: 'Cédula de extranjería' }];
  }

  cambiarPersona(t: 'natural' | 'juridica'): void {
    this.tipoPersona.set(t);
    this.tipoDocumento.set(t === 'juridica' ? 'NIT' : 'CC');
  }

  pagar(): void {
    const doc = this.documento().replace(/[. ]/g, '');
    const e: Record<string, string | null> = {
      banco: this.banco() ? null : 'Elige tu banco.',
      documento: !doc ? 'Escribe el número de documento.'
        : this.tipoDocumento() === 'NIT'
          ? (/^[0-9]{9,10}(-[0-9])?$/.test(doc) ? null : 'El NIT debe tener 9 o 10 dígitos, por ejemplo 900123456-7.')
          : R.documento(doc, this.tipoDocumento() === 'CC'),
      email: R.correo(this.email()),
    };
    const campos = Object.fromEntries(Object.entries(e).filter(([, v]) => !!v)) as Record<string, string>;
    this.errores.set(campos);
    if (Object.keys(campos).length) {
      this.error.set('Revisa los datos del pago.');
      enfocarPrimerError(campos);
      return;
    }
    this.error.set('');
    // La pasarela solo usa banco, tipo de cuenta y correo; el documento se
    // valida aqui y no viaja (no se guarda en ningun lado).
    this.pagarCon('pse', { banco: this.banco(), tipoCuenta: this.tipoCuenta(), correo: this.email() });
  }
}
