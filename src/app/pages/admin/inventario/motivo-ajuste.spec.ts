import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { AdminInventoryPage } from './inventario';
import { Product } from '../../../core/models';
import { configurar, sesionComo } from '../../../../testing/utilidades';

/** Front#103: el ajuste manual exige motivo y lo envía al MID. */
describe('inventario: motivo del ajuste', () => {
  let http: HttpTestingController;
  beforeEach(() => { localStorage.clear(); sesionComo('admin'); http = configurar([AdminInventoryPage]); });
  afterEach(() => localStorage.clear());

  it('sin motivo no ajusta; con motivo envía delta y motivo', () => {
    const c = TestBed.createComponent(AdminInventoryPage).componentInstance;
    const p = { id: '4', nombre: 'Escoba', stock: 10 } as Product;
    c.abrirAjuste(p);
    c.nuevoStock.set(7);
    c.guardarAjuste();
    expect(c.errorMotivo()).toContain('motivo');
    http.expectNone((r) => r.url.endsWith('/4/stock'));
    c.motivoAjuste.set('Conteo físico');
    c.guardarAjuste();
    expect(http.expectOne((r) => r.url.endsWith('/4/stock')).request.body).toEqual({ delta: -3, motivo: 'Conteo físico' });
  });
});
