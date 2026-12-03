import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService.logout', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    auth.login({ usuario: 'a@b.co', password: 'x' }).subscribe();
    http.expectOne((r) => r.url.endsWith('/login')).flush({ token: 'tk', user: { id: '1', email: 'a@b.co', rol: 'empleado' } });
  });

  it('revoca el token en el servidor y cierra la sesion local', () => {
    auth.logout();
    const req = http.expectOne(`${environment.apiUrl}${environment.endpoints.usuarios}/logout`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer tk');
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('sin revocar no llama al servidor (token ya invalido)', () => {
    auth.logout(false);
    http.expectNone((r) => r.url.endsWith('/logout'));
    expect(auth.isLoggedIn()).toBe(false);
  });
});
