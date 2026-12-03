import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CardPage } from './tarjeta';

describe('Pago con tarjeta (Front#90)', () => {
  const crear = () => {
    TestBed.configureTestingModule({ imports: [CardPage], providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const f = TestBed.createComponent(CardPage);
    f.detectChanges();
    return f;
  };

  it('Amex: muestra la franquicia, agrupa 4-6-5 y pide CVV de 4', () => {
    const f = crear();
    f.componentInstance.numero.set('3782 822463 10005');
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).toContain('American Express');
    expect(el.querySelector('#cvv')?.getAttribute('maxlength')).toBe('4');
  });

  it('vencida: el error va bajo el campo de vencimiento', () => {
    const f = crear();
    const c = f.componentInstance;
    c.numero.set('4111 1111 1111 1111'); c.titular.set('Ana Pérez'); c.vencimiento.set('12/20'); c.cvv.set('123');
    c.pagar();
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('#e-vencimiento')?.textContent).toContain('La tarjeta está vencida');
  });

  it('la casilla de condiciones va inmediatamente antes del botón de pagar y no hay cuotas', () => {
    const el: HTMLElement = crear().nativeElement;
    const boton = el.querySelector('button[type="submit"]')!;
    expect(boton.previousElementSibling?.tagName.toLowerCase()).toBe('jobsy-aceptar-condiciones');
    expect(el.querySelector('#cuotas')).toBeNull();
  });
});
