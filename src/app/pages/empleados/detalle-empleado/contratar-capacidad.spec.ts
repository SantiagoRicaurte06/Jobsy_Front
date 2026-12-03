import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { EmployeeDetailPage } from './detalle-empleado';
import { routes } from '../../../app.routes';

/** MID#60: contratar es una capacidad; un empleado contrata a otro, no a sí mismo. */
describe('contratar como empleado', () => {
  function crear(rol: string | null) {
    localStorage.clear();
    if (rol) localStorage.setItem('jobsy_session', JSON.stringify({ token: 'mock', user: { id: '5', rol } }));
    TestBed.configureTestingModule({
      imports: [EmployeeDetailPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    return TestBed.createComponent(EmployeeDetailPage).componentInstance;
  }
  afterEach(() => localStorage.clear());

  it('empleado contrata a otro pero no a sí mismo; admin no', () => {
    expect(crear('empleado').puedeContratar('8')).toBe(true);
    TestBed.resetTestingModule();
    expect(crear('empleado').puedeContratar('5')).toBe(false);
    TestBed.resetTestingModule();
    expect(crear('admin').puedeContratar('8')).toBe(false);
  });

  it('las rutas de contratar admiten empleador y empleado', () => {
    for (const p of ['agendar', 'contratacion/:id']) {
      const r = routes.flatMap((x) => x.children ?? []).find((x) => x.path === p);
      expect(r?.canActivate?.length, p).toBe(2);
    }
  });
});
