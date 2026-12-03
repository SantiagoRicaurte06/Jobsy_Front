import { TestBed } from '@angular/core/testing';
import { provideRouter, Route } from '@angular/router';
import { routes } from '../../../app.routes';
import { FooterComponent } from './footer';

/** Front#96: cada enlace del footer existe en la tabla de rutas; Blog y Trabaja con nosotros ya no. */
describe('enlaces del footer', () => {
  function existe(url: string, lista: Route[] = routes, base = ''): boolean {
    return lista.some((r) => {
      if (r.path === '**' || r.redirectTo !== undefined && r.path === '') return false;
      const completo = [base, r.path].filter(Boolean).join('/');
      if ('/' + completo === url) return true;
      return !!r.children && existe(url, r.children, completo);
    });
  }

  it('todas las rutas del footer existen', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(FooterComponent).componentInstance;
    const urls = f.columns.flatMap((c) => c.links.map((l) => l.path));
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(existe(u), u).toBe(true);
  });

  it('las rutas retiradas caen en la 404', () => {
    expect(existe('/empresa/blog')).toBe(false);
    expect(existe('/empresa/trabaja-con-nosotros')).toBe(false);
  });
});
