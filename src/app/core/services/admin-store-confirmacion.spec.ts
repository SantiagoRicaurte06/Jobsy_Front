import { TestBed } from '@angular/core/testing';
import { AdminStore } from './admin-store.service';
import { configurar, errorMid } from '../../../testing/utilidades';
import { Product } from '../models';

/** Front#127: la confirmación llega con el 2xx; si falla, el provisional desaparece. */
describe('AdminStore: confirmación tras la respuesta', () => {
  const datos = { nombre: 'Escoba', categoria: 'Aseo', precio: 1000, stock: 3 } as unknown as Omit<Product, 'id'>;

  it('con 500 al crear: no confirma, revierte y deja solo el error', () => {
    const http = configurar();
    const store = TestBed.inject(AdminStore);
    http.match(() => true).forEach((r) => r.flush([]));
    const ok = vi.fn();
    store.addProduct(datos, ok);
    expect(store.products().length).toBe(1);
    http.expectOne((r) => r.method === 'POST').flush(errorMid('Falló el servidor'), { status: 500, statusText: 'x' });
    expect(ok).not.toHaveBeenCalled();
    expect(store.products()).toEqual([]);
    expect(store.error()).toBeTruthy();
  });

  it('con 2xx confirma una vez', () => {
    const http = configurar();
    const store = TestBed.inject(AdminStore);
    http.match(() => true).forEach((r) => r.flush([]));
    const ok = vi.fn();
    store.addProduct(datos, ok);
    http.expectOne((r) => r.method === 'POST').flush({ ...datos, id: '9' });
    http.match(() => true).forEach((r) => r.flush([]));
    expect(ok).toHaveBeenCalledTimes(1);
    expect(store.products()[0].id).toBe('9');
  });
});
