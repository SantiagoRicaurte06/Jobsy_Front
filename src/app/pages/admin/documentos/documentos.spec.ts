import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { AdminDocumentosPage } from './documentos';

/** Front#78: el admin aprueba o rechaza con motivo los documentos pendientes. */
describe('AdminDocumentosPage', () => {
  let http: HttpTestingController;
  const pendiente = { id: '5', tipo: 'antecedentes', archivoUrl: 'http://localhost:9090/api/archivos/documentos/a.pdf', estado: 'pendiente', usuarioId: '3', nombre: 'Ana Ruiz' };

  function montar() {
    TestBed.configureTestingModule({
      imports: [AdminDocumentosPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(AdminDocumentosPage);
    http.expectOne((r) => r.url.endsWith('/admin/documentos') && r.params.get('estado') === 'pendiente').flush([pendiente]);
    f.detectChanges();
    return f;
  }
  afterEach(() => http.verify());

  it('lista los pendientes con su titular', () => {
    const f = montar();
    expect((f.nativeElement as HTMLElement).textContent).toContain('Ana Ruiz');
  });

  it('aprobar envía verificado y saca el documento de la cola', () => {
    const f = montar();
    f.componentInstance.aprobar(pendiente as never);
    const req = http.expectOne((r) => r.url.endsWith('/admin/documentos/5'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ estado: 'verificado', motivo: '' });
    req.flush({ ...pendiente, estado: 'verificado' });
    expect(f.componentInstance.items().length).toBe(0);
  });

  it('rechazar sin motivo no envía; con motivo sí', () => {
    const f = montar();
    const c = f.componentInstance;
    c.rechazando.set('5');
    c.motivo.set('mal');
    c.confirmarRechazo(pendiente as never);
    http.expectNone((r) => r.url.endsWith('/admin/documentos/5'));
    expect(c.error()).toContain('motivo');

    c.motivo.set('El documento está ilegible');
    c.confirmarRechazo(pendiente as never);
    const req = http.expectOne((r) => r.url.endsWith('/admin/documentos/5'));
    expect(req.request.body).toEqual({ estado: 'rechazado', motivo: 'El documento está ilegible' });
    req.flush({ ...pendiente, estado: 'rechazado' });
  });

  it('un conflicto (ya decidido por otro admin) se muestra', () => {
    const f = montar();
    f.componentInstance.aprobar(pendiente as never);
    http.expectOne((r) => r.url.endsWith('/admin/documentos/5')).flush(
      { error: { mensaje: 'Ese documento ya fue revisado.' } }, { status: 409, statusText: 'Conflict' });
    expect(f.componentInstance.error()).toContain('ya fue revisado');
  });
});
