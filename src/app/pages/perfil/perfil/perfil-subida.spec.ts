import { TestBed } from '@angular/core/testing';
import { HttpEventType } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { ProfilePage } from './perfil';
import { configurar, sesionComo } from '../../../../testing/utilidades';

/** Front#123: progreso, «subido» vs «actualizado» y reintento sin volver a elegir el archivo. */
describe('perfil: subida de documentos', () => {
  afterEach(() => localStorage.clear());

  function abrir(documentos: object[]) {
    sesionComo('empleado');
    const http: HttpTestingController = configurar([ProfilePage]);
    const f = TestBed.createComponent(ProfilePage);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/usuarios/perfil')).flush({ id: '5', rol: 'empleado', nombre: 'Ana', apellido: 'Ruiz' });
    http.expectOne((r) => r.url.endsWith('/documentos/requisitos')).flush({ listo: true, faltan: [] });
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/usuarios/documentos')).flush(documentos);
    http.match(() => true).forEach((r) => r.flush([]));
    const c = f.componentInstance;
    const archivo = new File(['%PDF-1.4'], 'a.pdf', { type: 'application/pdf' });
    c.elegirArchivo({ target: { files: [archivo], value: 'a.pdf' } } as unknown as Event);
    c.autorizaPerfil.set(true);
    c.subirDocumento();
    http.match((r) => r.url.includes('/legal/')).forEach((r) => r.flush({}));
    return { c, http };
  }

  it('primera carga: progreso y «subido»', () => {
    const { c, http } = abrir([]);
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/usuarios/documentos'));
    req.event({ type: HttpEventType.UploadProgress, loaded: 50, total: 100 });
    expect(c.progreso()).toBe(50);
    req.flush({ id: 'd1', tipo: 'antecedentes', estado: 'pendiente' });
    expect(c.exitoDocumento()).toContain('Documento subido');
    expect(c.progreso()).toBeNull();
  });

  it('mismo tipo: «actualizado»; un fallo deja reintentar con el mismo archivo', () => {
    const { c, http } = abrir([{ id: 'd0', tipo: 'antecedentes', estado: 'rechazado' }]);
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/usuarios/documentos')).error(new ProgressEvent('error'), { status: 0 });
    expect(c.errorDocumento()).toBeTruthy();
    expect(c.hayArchivo()).toBe(true);
    c.subirDocumento();
    http.match((r) => r.url.includes('/legal/')).forEach((r) => r.flush({}));
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/usuarios/documentos')).flush({ id: 'd2' });
    expect(c.exitoDocumento()).toContain('Documento actualizado');
  });
});
