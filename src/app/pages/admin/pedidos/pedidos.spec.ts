import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { AdminPedidosPage } from './pedidos';
import { configurar, errorMid } from '../../../../testing/utilidades';

/** MID#84: pedidos del admin con filtros, etiquetas legibles y guía al enviar. */
describe('admin: pedidos', () => {
  const pedido = { id: '7', numero: 'PED-00007', items: [], total: 50000, estado: 'procesando', metodoPago: 'pse', fecha: '2026-12-01T10:00:00Z' };

  function abrir() {
    const http: HttpTestingController = configurar([AdminPedidosPage]);
    const f = TestBed.createComponent(AdminPedidosPage);
    f.componentRef.setInput('q', 'PED-00007');
    f.detectChanges();
    const req = http.expectOne((r) => r.url.endsWith('/admin/pedidos'));
    expect(req.request.params.get('q')).toBe('PED-00007');
    req.flush({ items: [pedido], page: 1, pageSize: 20, total: 1, totalPages: 1, hasMore: false });
    f.detectChanges();
    return { f, http, el: f.nativeElement as HTMLElement };
  }

  it('muestra el estado con su etiqueta y pide la guía antes de enviar', () => {
    const { f, http, el } = abrir();
    expect(el.querySelector('.admin-pedidos__estado')?.textContent).toBe('Preparando');
    const c = f.componentInstance;
    c.avanzar(c.pedidos()[0]);
    c.confirmarEnvio();
    expect(c.erroresGuia()['numeroGuia']).toBeTruthy();
    http.expectNone((r) => r.method === 'PUT');

    c.guia = { transportadora: 'Servientrega', numeroGuia: '123', urlRastreo: '' };
    c.confirmarEnvio();
    const put = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/admin/pedidos/7/estado'));
    expect(put.request.body).toEqual({ estado: 'enviado', transportadora: 'Servientrega', numeroGuia: '123', urlRastreo: '' });
    put.flush({ ...pedido, estado: 'enviado', seguimiento: { transportadora: 'Servientrega', numeroGuia: '123' } });
    expect(c.pedidos()[0].seguimiento?.numeroGuia).toBe('123');
    expect(c.enviando()).toBeNull();
  });

  it('muestra los errores de campo del servidor', () => {
    const { f, http } = abrir();
    const c = f.componentInstance;
    c.avanzar(c.pedidos()[0]);
    c.guia = { transportadora: 'X', numeroGuia: '1', urlRastreo: '' };
    c.confirmarEnvio();
    http.expectOne((r) => r.method === 'PUT').flush(errorMid('Falta la guía', { numeroGuia: 'Obligatorio.' }), { status: 422, statusText: 'x' });
    expect(c.erroresGuia()['numeroGuia']).toBe('Obligatorio.');
  });
});
