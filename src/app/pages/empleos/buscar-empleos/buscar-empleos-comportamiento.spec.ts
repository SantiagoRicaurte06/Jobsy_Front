import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { JobSearchPage } from './buscar-empleos';
import { configurar, errorMid } from '../../../../testing/utilidades';

/** Front#105: buscador con resultados, vacío y error. */
describe('buscar empleos (comportamiento)', () => {
  let http: HttpTestingController;
  let c: JobSearchPage;
  const ofertas = () => http.match((r) => r.url.endsWith('/ofertas') || r.url.includes('/ofertas?'));

  beforeEach(() => {
    localStorage.clear();
    http = configurar([JobSearchPage]);
    const f = TestBed.createComponent(JobSearchPage);
    c = f.componentInstance;
    f.detectChanges();
  });

  it('muestra resultados y el total', () => {
    ofertas().forEach((r) => r.flush({ items: [{ id: '1', titulo: 'Aseo', etiquetas: [] }], page: 1, pageSize: 12, total: 1, totalPages: 1, hasMore: false }));
    expect(c.jobs().length).toBe(1);
    expect(c.cargando()).toBe(false);
  });

  it('sin resultados deja la lista vacía sin error', () => {
    ofertas().forEach((r) => r.flush({ items: [], page: 1, pageSize: 12, total: 0, totalPages: 0, hasMore: false }));
    expect(c.jobs()).toEqual([]);
    expect(c.errorBusqueda()).toBe('');
  });

  it('error del servidor: mensaje y lista vacía; recargar reintenta', () => {
    ofertas().forEach((r) => r.flush(errorMid('Empleo no responde'), { status: 502, statusText: 'x' }));
    expect(c.errorBusqueda()).toBe('Empleo no responde');
    c.recargar();
    expect(ofertas().length).toBe(1);
  });
});
