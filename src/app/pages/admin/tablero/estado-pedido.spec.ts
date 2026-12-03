import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminService } from '../../../core/services/admin.service';
import { Order } from '../../../core/models';
import { AdminDashboardPage } from './tablero';

describe('Tablero: ciclo de envío (MID#54)', () => {
  it('avanza pagado → procesando → enviado → entregado y no más', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const admin = TestBed.inject(AdminService);
    const pedidos: string[] = [];
    vi.spyOn(admin, 'setOrderStatus').mockImplementation((_id, e) => { pedidos.push(e); return of({} as Order); });
    const c = TestBed.createComponent(AdminDashboardPage).componentInstance;
    const o = { id: '1', numero: 'PED-1', estado: 'pagado', items: [], total: 0 } as unknown as Order;
    c.recentOrders.set([o]);
    for (let i = 0; i < 4; i++) c.avanzar(c.recentOrders()[0]);
    expect(pedidos).toEqual(['procesando', 'enviado', 'entregado']);
    expect(c.recentOrders()[0].estado).toBe('entregado');
    expect(c.siguiente(c.recentOrders()[0])).toBeNull();
  });
});
