import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { signal, computed } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { roleGuard } from './role.guard';

/** Front#99: un empleador que abre /app/hoja-de-vida es redirigido a su inicio. */
describe('roleGuard de la hoja de vida', () => {
  function con(rol: 'empleado' | 'empleador') {
    const r = signal(rol);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: AuthService, useValue: { role: r, isLoggedIn: () => true, homeUrl: computed(() => '/app/inicio') } }],
    });
    return TestBed.runInInjectionContext(() => roleGuard(['empleado'])({} as never, {} as never));
  }

  it('empleado entra', () => {
    expect(con('empleado')).toBe(true);
  });

  it('empleador es redirigido con aviso', () => {
    const r = con('empleador') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/app/inicio?aviso=sin-permiso');
  });
});
