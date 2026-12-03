import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AdminReportsPage } from './reportes';

const rep = (id: string, asignadoId?: string) => ({
  id, tipo: 'otro', asunto: 'A' + id, descripcion: 'd', estado: 'abierto', reportanteId: '9', fecha: '2026-12-01', asignadoId,
});

/** MID#64 en el panel: motivo al retirar y cuando el cambio lo exige, mis reportes. */
describe('AdminReportsPage: estados con motivo', () => {
  let http: HttpTestingController;
  function montar() {
    localStorage.setItem('jobsy_session', JSON.stringify({ token: 'mock', user: { id: '1', rol: 'admin' } }));
    TestBed.configureTestingModule({
      imports: [AdminReportsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(AdminReportsPage);
    f.detectChanges();
    http.match((r) => r.url.endsWith('/admin/reportes')).forEach((r) => r.flush([rep('1', '1'), rep('2', '7')]));
    return f.componentInstance;
  }
  afterEach(() => localStorage.clear());

  it('retirar pide motivo y lo envía', () => {
    const c = montar();
    c.eliminar('2', 'A2');
    http.expectNone((r) => r.method === 'DELETE');
    c.motivo.set('dup');
    c.confirmarMotivo();
    http.expectNone((r) => r.method === 'DELETE');
    c.motivo.set('Duplicado del #1');
    c.confirmarMotivo();
    expect(http.expectOne((r) => r.method === 'DELETE').request.url).toContain('motivo=Duplicado%20del%20%231');
  });

  it('un cambio que exige motivo lo pide y reintenta con él', () => {
    const c = montar();
    c.cambiarEstado('1', 'cerrado');
    http.expectOne((r) => r.method === 'PUT').flush(
      { error: { mensaje: 'Este cambio exige un motivo.', campos: { motivo: 'x' } } }, { status: 400, statusText: 'x' });
    expect(c.pideMotivo()).not.toBeNull();
    c.motivo.set('Spam confirmado');
    c.confirmarMotivo();
    expect(http.expectOne((r) => r.method === 'PUT').request.body).toEqual({ estado: 'cerrado', motivo: 'Spam confirmado' });
  });

  it('«Mis reportes» deja solo los asignados al agente', () => {
    const c = montar();
    c.soloMios.set(true);
    expect(c.visibles().map((r) => r.id)).toEqual(['1']);
  });
});
