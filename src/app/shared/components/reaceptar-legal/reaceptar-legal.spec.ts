import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ReaceptarLegalComponent } from './reaceptar-legal';
import { VERSIONES } from '../../../pages/legal/textos';

/** Front#79: re-aceptación cuando cambia la versión vigente. */
describe('ReaceptarLegalComponent', () => {
  let http: HttpTestingController;

  function montar(aceptadas: Record<string, string>) {
    localStorage.setItem('jobsy_session', JSON.stringify({ token: 'h.' + btoa(JSON.stringify({ exp: 9999999999 })) + '.f', user: { id: '3', rol: 'empleado' } }));
    TestBed.configureTestingModule({
      imports: [ReaceptarLegalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(ReaceptarLegalComponent);
    http.match((r) => r.url.endsWith('/legal/versiones')).forEach((r) =>
      r.flush(Object.entries(VERSIONES).map(([documento, version]) => ({ documento, version, vigenteDesde: '', aceptable: true, historial: [] }))));
    http.match((r) => r.url.endsWith('/legal/aceptaciones')).forEach((r) => r.flush(aceptadas));
    f.detectChanges();
    return f;
  }
  afterEach(() => localStorage.clear());

  it('no pide nada si ya aceptó las versiones vigentes', () => {
    const f = montar({ ...VERSIONES });
    expect((f.nativeElement as HTMLElement).querySelector('[role=dialog]')).toBeNull();
  });

  it('pide solo lo que cambió y registra la aceptación antes de cerrar', () => {
    const f = montar({ terminos_usuarios: VERSIONES.terminos_usuarios, tratamiento_datos: '0.9' });
    const c = f.componentInstance;
    expect(c.pendientes()).toEqual(['tratamiento_datos']);
    expect(c.completas()).toBe(false);
    c.datos.set(true);
    c.aceptar();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/legal/aceptaciones'));
    expect(req.request.body.aceptaciones).toEqual([{ documento: 'tratamiento_datos', version: VERSIONES.tratamiento_datos }]);
    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(c.pendientes()).toEqual([]);
  });
});
