import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { CheckoutBase } from './checkout-base';
import { CartService, DeliveryService } from '../../../core/services';
import { PaymentMethod } from '../../../core/models';
import { MOCK_PRODUCTS } from '../../../mocks';
import { configurar, errorMid, sesionComo } from '../../../../testing/utilidades';

class Pago extends CheckoutBase {
  pagar(m: PaymentMethod) { this.pagarCon(m); }
}

/** Front#105: checkout por método, con caso feliz, validación, rechazo y error de servidor. */
describe('checkout (comportamiento)', () => {
  let http: HttpTestingController;
  let pago: Pago;
  let cart: CartService;
  let nav: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    sesionComo('empleador');
    http = configurar();
    nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    cart = TestBed.inject(CartService);
    cart.add(MOCK_PRODUCTS[0]);
    const entrega = TestBed.inject(DeliveryService);
    entrega.confirmar({ nombre: 'Ana', telefono: '3001234567', direccion: 'Cra 1 # 2-3', ciudad: 'Bogotá' }, false);
    entrega.aceptaCondiciones.set(true);
    pago = TestBed.runInInjectionContext(() => new Pago());
  });
  // El carrito se sincroniza con el servidor; aqui no se prueba.
  afterEach(() => { http.match((r) => r.url.includes('/tienda/carrito')).forEach((r) => r.flush(null)); http.verify(); localStorage.clear(); });

  const aceptar = () => http.expectOne((r) => r.url.endsWith('/legal/aceptaciones')).flush(null, { status: 204, statusText: 'ok' });
  const pedido = () => http.expectOne((r) => r.url.endsWith('/pedidos'));

  for (const metodo of ['tarjeta', 'pse', 'saldo'] as PaymentMethod[]) {
    it(`${metodo}: aprobado vacía el carrito y lleva a Mis pedidos`, () => {
      pago.pagar(metodo);
      aceptar();
      const req = pedido();
      expect(req.request.body.metodoPago).toBe(metodo);
      req.flush({ id: '1', numero: 'PED-1', estadoPago: 'aprobado' });
      expect(cart.isEmpty()).toBe(true);
      expect(nav).toHaveBeenCalledWith(['/app/pedidos'], { queryParams: { pedido: 'PED-1' } });
    });
  }

  it('sin aceptar condiciones no llama al servidor', () => {
    TestBed.inject(DeliveryService).aceptaCondiciones.set(false);
    pago.pagar('tarjeta');
    expect(pago.error()).toContain('condiciones');
  });

  it('rechazado: se queda, conserva el carrito y lo dice', () => {
    pago.pagar('tarjeta');
    aceptar();
    pedido().flush({ id: '1', numero: 'PED-1', estadoPago: 'rechazado' });
    expect(cart.isEmpty()).toBe(false);
    expect(pago.error()).toContain('rechazó');
    expect(nav).not.toHaveBeenCalled();
  });

  it('error del servidor: muestra el mensaje y reintenta con la misma clave', () => {
    pago.pagar('tarjeta');
    aceptar();
    const r1 = pedido();
    const clave = r1.request.headers.get('Idempotency-Key');
    r1.flush(errorMid('Sin stock de Escoba'), { status: 409, statusText: 'x' });
    expect(pago.error()).toBe('Sin stock de Escoba');
    expect(cart.isEmpty()).toBe(false);
    pago.pagar('tarjeta');
    aceptar();
    const r2 = pedido();
    expect(r2.request.headers.get('Idempotency-Key')).toBe(clave);
    r2.flush({ id: '1', numero: 'PED-2', estadoPago: 'aprobado' });
  });
});
