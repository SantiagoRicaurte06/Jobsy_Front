import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ProfilePage } from './perfil';
import { configurar, sesionComo } from '../../../../testing/utilidades';

/** MID#80: sin perfil mínimo la subida de documentos está bloqueada y dice qué falta. */
describe('perfil: requisitos para verificarse', () => {
  afterEach(() => localStorage.clear());

  function abrir(requisitos: object) {
    sesionComo('empleado');
    const http: HttpTestingController = configurar([ProfilePage]);
    const f = TestBed.createComponent(ProfilePage);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/usuarios/perfil')).flush({ id: '5', rol: 'empleado', nombre: 'Ana', apellido: 'Ruiz' });
    http.expectOne((r) => r.url.endsWith('/documentos/requisitos')).flush(requisitos);
    http.match(() => true).forEach((r) => r.flush([]));
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('lista lo que falta y deshabilita la subida', () => {
    const el = abrir({ listo: false, faltan: [{ campo: 'documento', texto: 'Tu número de documento', ruta: '/app/perfil/editar' }] });
    expect(el.querySelector('.perfil__faltan')?.textContent).toContain('Tu número de documento');
    expect((el.querySelector('.perfil__upload-campos') as HTMLFieldSetElement).disabled).toBe(true);
  });

  it('con el perfil completo la subida queda habilitada', () => {
    const el = abrir({ listo: true, faltan: [] });
    expect(el.querySelector('.perfil__faltan')).toBeNull();
    expect((el.querySelector('.perfil__upload-campos') as HTMLFieldSetElement).disabled).toBe(false);
  });
});
