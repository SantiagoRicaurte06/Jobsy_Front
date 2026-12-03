import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CartService, DeliveryService, LegalService, OrderService } from '../../../core/services';
import { CheckoutBase } from './checkout-base';

@Component({ template: '' })
class Pago extends CheckoutBase {
  pagar() { this.pagarCon('tarjeta'); }
}

describe('CheckoutBase: reintentos sin doble cobro', () => {
  it('reutiliza la clave tras un error y la renueva cuando el servidor responde', () => {
    const claves: (string | undefined)[] = [];
    let falla = true;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OrderService, useValue: {
          checkout: (_i: unknown, _m: unknown, _d: unknown, clave?: string) => {
            claves.push(clave);
            return falla ? throwError(() => ({ error: {} })) : of({ estadoPago: 'rechazado' });
          },
        } },
        { provide: CartService, useValue: { isEmpty: () => false, items: () => [], clear: () => {} } },
        { provide: DeliveryService, useValue: { datos: () => ({}), confirmados: () => true, aceptaCondiciones: () => true, editar: () => {} } },
        { provide: LegalService, useValue: { aceptar: () => of(null) } },
      ],
    });
    const c = TestBed.createComponent(Pago).componentInstance;
    c.pagar();
    c.pagar();
    falla = false;
    c.pagar();
    c.pagar();
    expect(claves[0]).toBeTruthy();
    expect(claves[1]).toBe(claves[0]);
    expect(claves[2]).toBe(claves[0]);
    expect(claves[3]).not.toBe(claves[0]);
  });
});
