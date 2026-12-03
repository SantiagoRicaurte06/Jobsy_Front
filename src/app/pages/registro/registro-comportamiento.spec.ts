import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { CreateAccountPage } from './crear-cuenta/crear-cuenta';
import { SelectRolePage } from './elegir-rol/elegir-rol';
import { RegistrationService } from '../../core/services';
import { configurar, errorMid } from '../../../testing/utilidades';

/** Front#105: registro paso a paso, con validación y error del servidor. */
describe('registro (comportamiento)', () => {
  let http: HttpTestingController;
  let nav: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    http = configurar([CreateAccountPage, SelectRolePage]);
    nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('crear cuenta: marca cada campo inválido y no avanza', () => {
    const c = TestBed.createComponent(CreateAccountPage).componentInstance;
    c.email.set('no-es-correo');
    c.password.set('Clave12345');
    c.confirm.set('Otra');
    c.submit();
    const e = c.errores();
    expect(e['nombre']).toBeTruthy();
    expect(e['email']).toBeTruthy();
    expect(e['confirm']).toContain('no coinciden');
    expect(e['aceptaciones']).toBeTruthy();
    expect(nav).not.toHaveBeenCalled();
  });

  it('crear cuenta válida pasa a elegir rol; el alta crea la cuenta y entra', () => {
    const c = TestBed.createComponent(CreateAccountPage).componentInstance;
    c.nombre.set('Ana'); c.apellido.set('Ruiz'); c.email.set('ana@x.co');
    c.password.set('Clave12345!'); c.confirm.set('Clave12345!');
    c.aceptaTerminos.set(true); c.aceptaDatos.set(true);
    c.submit();
    expect(c.error()).toBe('');
    expect(nav).toHaveBeenCalledWith(['/registro/rol']);

    const r = TestBed.createComponent(SelectRolePage).componentInstance;
    r.select('empleado');
    r.continue();
    http.expectOne((q) => q.url.endsWith('/usuarios/registro') || q.url.endsWith('/usuarios')).flush({ id: '9' });
    http.expectOne((q) => q.url.endsWith('/usuarios/login')).flush({ token: 'mock', user: { id: '9', rol: 'empleado', nombre: 'Ana', apellido: 'Ruiz', email: 'ana@x.co' } });
    expect(nav).toHaveBeenCalledWith(['/registro/checklist']);
    expect(TestBed.inject(RegistrationService).draft().password).toBe('');
  });

  it('correo ya registrado: el error del servidor se muestra y no entra', () => {
    TestBed.inject(RegistrationService).patch({ nombre: 'Ana', apellido: 'Ruiz', email: 'ana@x.co', password: 'Clave12345!' });
    const r = TestBed.createComponent(SelectRolePage).componentInstance;
    r.select('empleador');
    r.continue();
    http.match(() => true)[0].flush(errorMid('Ya existe una cuenta con ese correo.'), { status: 409, statusText: 'x' });
    expect(r.error()).toBe('Ya existe una cuenta con ese correo.');
    expect(r.cargando()).toBe(false);
  });
});
