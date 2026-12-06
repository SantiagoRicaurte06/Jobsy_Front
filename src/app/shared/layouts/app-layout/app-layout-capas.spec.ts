import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { AppLayoutComponent } from './app-layout';
import { configurar, sesionComo } from '../../../../testing/utilidades';

/** Front#126: con el diálogo de re-aceptación abierto, nada más se puede tocar. */
describe('marco privado: bloqueo bajo el diálogo legal', () => {
  afterEach(() => localStorage.clear());

  function montar(aceptadas: Record<string, string>) {
    sesionComo('empleado');
    const http: HttpTestingController = configurar([AppLayoutComponent]);
    const f = TestBed.createComponent(AppLayoutComponent);
    f.detectChanges();
    http.match((r) => r.url.endsWith('/legal/versiones')).forEach((r) =>
      r.flush([{ documento: 'terminos_usuarios', version: '2.0' }, { documento: 'tratamiento_datos', version: '1.0' }]));
    http.match((r) => r.url.endsWith('/legal/aceptaciones')).forEach((r) => r.flush(aceptadas));
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('vuelve inerte la cabecera y el contenido mientras falta aceptar', () => {
    const el = montar({ terminos_usuarios: '1.0', tratamiento_datos: '1.0' });
    expect(el.querySelector('[role=dialog]')).not.toBeNull();
    expect(el.querySelector('jobsy-header')?.hasAttribute('inert')).toBe(true);
    expect(el.querySelector('.cuerpo_marco_privado')?.hasAttribute('inert')).toBe(true);
  });

  it('sin nada pendiente no bloquea', () => {
    const el = montar({ terminos_usuarios: '2.0', tratamiento_datos: '1.0' });
    expect(el.querySelector('[role=dialog]')).toBeNull();
    expect(el.querySelector('jobsy-header')?.hasAttribute('inert')).toBe(false);
  });
});
