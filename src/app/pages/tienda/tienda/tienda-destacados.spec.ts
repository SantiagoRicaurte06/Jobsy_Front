import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { StorePage } from './tienda';
import { configurar } from '../../../../testing/utilidades';

/** Front#120: carrusel con todos los destacados y rejilla sin exclusiones. */
describe('tienda: destacados', () => {
  const prod = (id: string, extra = {}) => ({ id, nombre: 'P' + id, categoria: 'Jardinería', precio: 1000, stock: 3, totalResenas: 0, calificacion: 0, estado: 'destacado', ...extra });
  const pagina = (items: unknown[]) => ({ items, total: items.length, page: 1, pageSize: 9, hasMore: false });

  function abrir(destacados: unknown[], rejilla: unknown[]) {
    const http: HttpTestingController = configurar([StorePage]);
    const f = TestBed.createComponent(StorePage);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/productos') && r.params.get('destacados') === 'true').flush(pagina(destacados));
    http.expectOne((r) => r.url.endsWith('/productos') && !r.params.has('destacados')).flush(pagina(rejilla));
    http.match(() => true).forEach((r) => r.flush([]));
    f.detectChanges();
    return { c: f.componentInstance, el: f.nativeElement as HTMLElement, f };
  }

  it('sin destacados no hay sección', () => {
    const { el } = abrir([], [prod('1')]);
    expect(el.querySelector('.carrusel_destacados')).toBeNull();
  });

  it('con uno no hay controles', () => {
    const { el } = abrir([prod('16')], [prod('16')]);
    expect(el.querySelector('.carrusel_destacados')).toBeTruthy();
    expect(el.querySelector('.controles_destacados')).toBeNull();
  });

  it('con varios se recorren todos y la rejilla también los lista', () => {
    const { c, el, f } = abrir([prod('16'), prod('10'), prod('9')], [prod('16'), prod('17')]);
    expect(el.querySelectorAll('.puntos_destacados button').length).toBe(3);
    expect(c.products().map((p) => p.id)).toEqual(['16', '17']);
    c.irDestacado(-1);
    f.detectChanges();
    expect(c.destacado()?.id).toBe('9');
  });
});
