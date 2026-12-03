import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { MyOrdersPage } from './mis-pedidos';
import { Order } from '../../../core/models';

describe('MyOrdersPage', () => {
  let component: MyOrdersPage;
  let fixture: ComponentFixture<MyOrdersPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyOrdersPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MyOrdersPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  for (const [filtro, texto] of [
    ['en_curso', 'No tienes pedidos en curso.'],
    ['entregados', 'No tienes pedidos entregados.'],
    ['cancelados', 'No tienes pedidos cancelados ni reembolsos.'],
  ] as const) {
    it(`pestaña ${filtro} vacía → «${texto}»`, async () => {
      // Un pedido en un grupo distinto del filtrado, para que la pestaña quede vacía.
      const estado = filtro === 'entregados' ? 'cancelado' : 'entregado';
      component.pedidos.set([{ id: '1', numero: 'P1', items: [], total: 0, estado } as unknown as Order]);
      component.cargando.set(false);
      component.filtro.set(filtro);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.pedidos__vacio')?.textContent).toContain(texto);
    });
  }
});
