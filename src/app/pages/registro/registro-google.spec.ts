import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { AuthService, RegistrationService } from '../../core/services';
import { LoginPage } from '../acceso/ingreso/ingreso';
import { CreateAccountPage } from './crear-cuenta/crear-cuenta';
import { SelectRolePage } from './elegir-rol/elegir-rol';

/** Front#74: alta nueva con la identidad de Google, de punta a punta en el Front. */
describe('registro con Google', () => {
  let http: HttpTestingController;
  let nav: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => http.verify());

  it('un correo sin cuenta lleva al asistente con los datos de Google y sin sesión', () => {
    const c = TestBed.createComponent(LoginPage).componentInstance;
    http.match(() => true).forEach((r) => r.flush({ clientId: '' })); // config de Google
    c.google('id-token');
    http.expectOne((r) => r.url.endsWith('/login/google') && r.method === 'POST').flush({
      registroGoogle: { token: 'tok-reg', email: 'ana@gmail.com', nombre: 'Ana', apellido: 'Ruiz' },
    });
    const d = TestBed.inject(RegistrationService).draft();
    expect(d.googleToken).toBe('tok-reg');
    expect(d.email).toBe('ana@gmail.com');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
    expect(nav).toHaveBeenCalledWith(['/registro/crear-cuenta']);
  });

  it('crear cuenta con Google: correo fijo, sin contraseña y exige las autorizaciones', () => {
    TestBed.inject(RegistrationService).patch({ googleToken: 'tok-reg', email: 'ana@gmail.com', nombre: 'Ana', apellido: 'Ruiz' });
    const f = TestBed.createComponent(CreateAccountPage);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect((el.querySelector('#email') as HTMLInputElement).readOnly).toBe(true);
    expect(el.querySelector('#password')).toBeNull();

    f.componentInstance.submit();
    expect(f.componentInstance.errores()['aceptaciones']).toBeTruthy();
    f.componentInstance.aceptaTerminos.set(true);
    f.componentInstance.aceptaDatos.set(true);
    f.componentInstance.submit();
    expect(nav).toHaveBeenCalledWith(['/registro/rol']);
  });

  it('elegir rol crea la cuenta con el token de Google y deja la sesión abierta', () => {
    TestBed.inject(RegistrationService).patch({ googleToken: 'tok-reg', email: 'ana@gmail.com', nombre: 'Ana', apellido: 'Ruiz' });
    const c = TestBed.createComponent(SelectRolePage).componentInstance;
    c.select('empleado');
    c.continue();
    const req = http.expectOne((r) => r.url.endsWith('/registro'));
    expect(req.request.body.credencialGoogle).toBe('tok-reg');
    expect(req.request.body.password).toBe('');
    req.flush({ token: 'jwt', user: { id: '9', nombre: 'Ana', apellido: 'Ruiz', email: 'ana@gmail.com', rol: 'empleado' } });
    http.expectNone((r) => r.url.endsWith('/login'));
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(true);
    expect(nav).toHaveBeenCalledWith(['/registro/checklist']);
  });

  it('si el token de alta venció pide volver a entrar con Google', () => {
    TestBed.inject(RegistrationService).patch({ googleToken: 'viejo', email: 'ana@gmail.com', nombre: 'Ana', apellido: 'Ruiz' });
    const c = TestBed.createComponent(SelectRolePage).componentInstance;
    c.select('empleador');
    c.continue();
    http.expectOne((r) => r.url.endsWith('/registro')).flush(
      { error: { codigo: 'VALIDACION', mensaje: 'x', campos: { credencialGoogle: 'Vencido.' } } },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(c.error()).toContain('Vuelve a entrar con Google');
    expect(TestBed.inject(RegistrationService).draft().googleToken).toBe('');
  });
});
