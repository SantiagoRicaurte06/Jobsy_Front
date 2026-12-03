import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { DobleFactorComponent } from './doble-factor';

/** Front#110: activar con código, mostrar los códigos una vez y desactivar con contraseña. */
describe('DobleFactorComponent', () => {
  let http: HttpTestingController;
  const usuario = { id: '3', nombre: 'Ana', apellido: 'R', email: 'a@x.co', rol: 'empleado' };

  function montar(activo: boolean) {
    TestBed.configureTestingModule({
      imports: [DobleFactorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(DobleFactorComponent);
    http.expectOne((r) => r.url.endsWith('/doble-factor')).flush({ activo, codigosRestantes: activo ? 7 : 0 });
    f.detectChanges();
    return f;
  }
  afterEach(() => http.verify());

  it('activa con el código y muestra los códigos de recuperación', () => {
    const f = montar(false);
    const c = f.componentInstance;
    c.empezar();
    http.expectOne((r) => r.url.endsWith('/doble-factor/activar')).flush({ desafio: 'd1' });
    c.codigo.set('123456');
    c.confirmar();
    const req = http.expectOne((r) => r.url.endsWith('/doble-factor/confirmar'));
    expect(req.request.body).toEqual({ desafio: 'd1', codigo: '123456' });
    req.flush({ token: 't2', user: usuario, codigosRecuperacion: ['AAAAA-BBBBB', 'CCCCC-DDDDD'] });
    f.detectChanges();
    expect(c.activo()).toBe(true);
    expect((f.nativeElement as HTMLElement).textContent).toContain('AAAAA-BBBBB');
  });

  it('desactivar exige la contraseña', () => {
    const f = montar(true);
    const c = f.componentInstance;
    c.desactivando.set(true);
    c.desactivar();
    http.expectNone((r) => r.url.endsWith('/desactivar'));
    expect(c.error()).toContain('contraseña');
    c.password.set('clave1234');
    c.desactivar();
    http.expectOne((r) => r.url.endsWith('/doble-factor/desactivar')).flush({ token: 't3', user: usuario });
    expect(c.activo()).toBe(false);
  });
});
