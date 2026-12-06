import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CLAVE_BORRADOR, RegistrationService } from './registration.service';

describe('RegistrationService: borrador persistente (Front#94)', () => {
  beforeEach(() => sessionStorage.clear());

  const crear = () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    return TestBed.inject(RegistrationService);
  };

  it('guarda lo escrito sin contraseña ni documento y lo recupera al recargar', () => {
    const r = crear();
    r.patch({ password: 'Secreta2026', documento: '1234567890', googleToken: 'tok', experiencia: '6 años en hogares', ciudad: 'Yopal', barrio: 'Centro' });
    TestBed.tick();
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR)!);
    expect(guardado.experiencia).toBe('6 años en hogares');
    expect(guardado.barrio).toBe('Centro');
    expect(guardado.password).toBeUndefined();
    expect(guardado.documento).toBeUndefined();
    expect(guardado.googleToken).toBeUndefined(); // Front#122

    TestBed.resetTestingModule();
    const otra = crear(); // como tras recargar la pagina
    expect(otra.draft().ciudad).toBe('Yopal');
    expect(otra.draft().barrio).toBe('Centro');
    expect(otra.draft().password).toBe('');
  });

  it('pide completar los pasos anteriores y se limpia al terminar', () => {
    const r = crear();
    expect(r.pasoPendiente(2)).toBe('/registro/paso-1');
    r.patch({ rol: 'empleado', genero: 'Femenino', fechaNacimiento: '1990-01-01' });
    expect(r.pasoPendiente(2)).toBe('/registro/paso-1'); // sin documento no se avanza (Front#122)
    r.patch({ documento: '1234567890' });
    expect(r.pasoPendiente(2)).toBeNull();
    expect(r.pasoPendiente(3)).toBe('/registro/paso-2');
    r.patch({ modalidades: ['por_horas'] });
    expect(r.pasoPendiente(3)).toBeNull();
    r.reset();
    expect(sessionStorage.getItem(CLAVE_BORRADOR)).toBeNull();
  });
});
