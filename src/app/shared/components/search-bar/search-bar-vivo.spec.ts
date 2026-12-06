import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { SearchBarComponent } from './search-bar';
import { EmployeeSearchPage } from '../../../pages/empleados/buscar-empleados/buscar-empleados';
import { configurar } from '../../../../testing/utilidades';

/** Front#119: búsqueda en vivo con pausa y sin respuestas viejas. */
describe('búsqueda en vivo', () => {
  afterEach(() => vi.useRealTimers());

  it('emite tras 300 ms, una vez por texto distinto, también al borrar', () => {
    vi.useFakeTimers();
    configurar([SearchBarComponent]);
    const f = TestBed.createComponent(SearchBarComponent);
    f.detectChanges();
    const vistos: string[] = [];
    f.componentInstance.cambio.subscribe((v) => vistos.push(v.termino));
    const c = f.componentInstance;
    c.escribir('termino', 'L');
    c.escribir('termino', 'Lau');
    vi.advanceTimersByTime(299);
    expect(vistos).toEqual([]);
    vi.advanceTimersByTime(1);
    c.escribir('termino', 'Lau ');
    vi.advanceTimersByTime(300);
    c.escribir('termino', '');
    vi.advanceTimersByTime(300);
    expect(vistos).toEqual(['Lau', '']);
  });

  it('una consulta nueva cancela la anterior: gana la última', () => {
    const http: HttpTestingController = configurar([EmployeeSearchPage]);
    const f = TestBed.createComponent(EmployeeSearchPage);
    f.detectChanges();
    const vieja = http.expectOne((r) => r.url.endsWith('/empleados') && r.method === 'GET');
    f.componentInstance.recargar();
    expect(vieja.cancelled).toBe(true);
    const nueva = http.expectOne((r) => r.url.endsWith('/empleados') && r.method === 'GET');
    nueva.flush({ items: [{ id: '2', nombre: 'Laura' }], page: 1, pageSize: 9, total: 1, totalPages: 1, hasMore: false });
    expect(f.componentInstance.employees().map((e) => e.id)).toEqual(['2']);
  });
});
