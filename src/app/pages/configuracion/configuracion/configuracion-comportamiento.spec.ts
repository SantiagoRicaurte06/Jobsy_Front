import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { SettingsPage } from './configuracion';
import { AuthService } from '../../../core/services';
import { configurar, errorMid, sesionComo } from '../../../../testing/utilidades';

/** Front#105: guardar preferencias, contraseña y baja. */
describe('configuración (comportamiento)', () => {
  let http: HttpTestingController;
  let c: SettingsPage;

  beforeEach(() => {
    localStorage.clear();
    sesionComo('empleado');
    http = configurar([SettingsPage]);
    c = TestBed.createComponent(SettingsPage).componentInstance;
  });
  afterEach(() => localStorage.clear());

  it('guardar: éxito y error del servidor', () => {
    c.guardar();
    const r1 = http.expectOne((r) => r.method === 'PUT');
    r1.flush(r1.request.body);
    expect(c.guardado()).toBe(true);
    c.guardar();
    http.expectOne((r) => r.method === 'PUT').flush(errorMid('Servicio no disponible'), { status: 502, statusText: 'x' });
    expect(c.error()).toBe('Servicio no disponible');
  });

  it('contraseña: valida la confirmación sin llamar al servidor', () => {
    c.passwordActual.set('Actual1234');
    c.passwordNueva.set('Nueva12345');
    c.passwordConfirm.set('Otra12345');
    c.cambiarPassword();
    expect(c.errorPassword()).toContain('no coinciden');
    http.expectNone((r) => r.url.includes('password'));
  });

  it('baja: exige contraseña, informa error y al confirmar cierra la sesión', () => {
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    c.confirmarBaja();
    expect(c.errorBaja()).toContain('contraseña');
    c.passwordBaja.set('mal');
    c.confirmarBaja();
    http.expectOne((r) => r.url.endsWith('/usuarios/baja')).flush(errorMid('Contraseña incorrecta.'), { status: 401, statusText: 'x' });
    expect(c.errorBaja()).toBe('Contraseña incorrecta.');
    c.passwordBaja.set('Buena1234');
    c.confirmarBaja();
    http.expectOne((r) => r.url.endsWith('/usuarios/baja')).flush(null, { status: 204, statusText: 'ok' });
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
    expect(nav).toHaveBeenCalledWith(['/']);
  });
});
