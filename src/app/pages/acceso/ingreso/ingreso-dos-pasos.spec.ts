import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../../core/services';
import { LoginPage } from './ingreso';

/** Front#110: con 2FA el login pide el código y solo entonces hay sesión. */
describe('ingreso en dos pasos', () => {
  let http: HttpTestingController;

  function montar() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const nav = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const f = TestBed.createComponent(LoginPage);
    f.detectChanges();
    http.match((r) => r.url.endsWith('/login/google')).forEach((r) => r.flush({ clientId: '' }));
    const c = f.componentInstance;
    c.usuario.set('ana@x.co');
    c.password.set('clave1234');
    c.submit();
    http.expectOne((r) => r.url.endsWith('/usuarios/login')).flush({ desafio: 'd1', user: {} });
    f.detectChanges();
    return { f, c, nav };
  }
  afterEach(() => http.verify());

  it('sin código no hay sesión y se muestra el paso del código', () => {
    const { f } = montar();
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
    expect((f.nativeElement as HTMLElement).querySelector('#codigo')).toBeTruthy();
  });

  it('el código correcto abre la sesión', () => {
    const { c, nav } = montar();
    c.codigo.set('123456');
    c.enviarCodigo();
    const req = http.expectOne((r) => r.url.endsWith('/login/codigo'));
    expect(req.request.body).toEqual({ desafio: 'd1', codigo: '123456' });
    req.flush({ token: 'jwt', user: { id: '3', nombre: 'Ana', apellido: 'R', email: 'ana@x.co', rol: 'empleado' } });
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(true);
    expect(nav).toHaveBeenCalled();
  });

  it('desafío vencido o agotado vuelve al formulario con el error', () => {
    const { c } = montar();
    c.codigo.set('000000');
    c.enviarCodigo();
    http.expectOne((r) => r.url.endsWith('/login/codigo')).flush(
      { error: { mensaje: 'El codigo no es valido o ya vencio. Inicia sesion de nuevo.' } }, { status: 401, statusText: 'x' });
    expect(c.desafio()).toBe('');
    expect(c.error()).toContain('vencio');
  });
});
