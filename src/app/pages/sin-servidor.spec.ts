import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { JobDetailPage } from './empleos/detalle-empleo/detalle-empleo';
import { StorePage } from './tienda/tienda/tienda';
import { AccountPlanPage } from './cuenta/plan/plan';
import { AdminDashboardPage } from './admin/tablero/tablero';
import { MyApplicationsPage } from './postulaciones/mis-postulaciones/mis-postulaciones';
import { configurar, sesionComo } from '../../testing/utilidades';

/**
 * Front#88: con el MID caído (status 0) ninguna de estas pantallas se queda
 * cargando y todas explican el fallo. Antes se quedaban con el spinner.
 */
describe('pantallas sin servidor', () => {
  const casos: [string, Type<unknown>][] = [
    ['detalle de oferta', JobDetailPage],
    ['tienda', StorePage],
    ['plan', AccountPlanPage],
    ['tablero admin', AdminDashboardPage],
    ['mis postulaciones', MyApplicationsPage],
  ];
  afterEach(() => localStorage.clear());

  for (const [nombre, pagina] of casos) {
    it(`${nombre}: sale de la carga y muestra el error`, () => {
      localStorage.clear();
      sesionComo(nombre === 'tablero admin' ? 'admin' : 'empleado');
      const http: HttpTestingController = configurar([pagina]);
      const f = TestBed.createComponent(pagina);
      if (pagina === JobDetailPage) f.componentRef.setInput('id', '1');
      f.detectChanges();
      for (const r of http.match(() => true)) if (!r.cancelled) r.error(new ProgressEvent('error'), { status: 0, statusText: '' });
      f.detectChanges();
      const c = f.componentInstance as { cargando: () => boolean; errorCarga: () => string };
      expect(c.cargando(), nombre).toBe(false);
      expect(c.errorCarga(), nombre).toContain('conexión');
      expect((f.nativeElement as HTMLElement).querySelector('[role=alert]'), nombre).toBeTruthy();
    });
  }
});
