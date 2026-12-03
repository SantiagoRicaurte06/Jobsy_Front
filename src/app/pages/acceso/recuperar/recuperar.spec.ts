import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../core/services';
import { ForgotPasswordPage } from './recuperar';

describe('ForgotPasswordPage', () => {
  async function montar(token: string | null, auth: Partial<AuthService>) {
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } } },
      ],
    }).compileComponents();
    const f = TestBed.createComponent(ForgotPasswordPage);
    f.detectChanges();
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    return { f, c: f.componentInstance, nav };
  }

  it('pide el enlace y va a la confirmación con el correo', async () => {
    const pedir = vi.fn(() => of(undefined));
    const { c, nav } = await montar(null, { requestPasswordReset: pedir });
    c.email.set('ana@x.co');
    c.submit();
    expect(pedir).toHaveBeenCalledWith('ana@x.co');
    expect(nav).toHaveBeenCalledWith(['/auth/correo-enviado'], { queryParams: { email: 'ana@x.co' } });
  });

  it('con token cambia la contraseña y vuelve al ingreso', async () => {
    const cambiar = vi.fn(() => of(undefined));
    const { c, nav } = await montar('abc', { resetPassword: cambiar });
    c.password.set('clave1234');
    c.confirmacion.set('clave1234');
    c.restablecer();
    expect(cambiar).toHaveBeenCalledWith('abc', 'clave1234');
    expect(nav).toHaveBeenCalledWith(['/auth/login'], { queryParams: { motivo: 'restablecida' } });
  });

  it('no envía si las contraseñas no coinciden', async () => {
    const cambiar = vi.fn(() => of(undefined));
    const { c } = await montar('abc', { resetPassword: cambiar });
    c.password.set('clave1234');
    c.confirmacion.set('otra12345');
    c.restablecer();
    expect(cambiar).not.toHaveBeenCalled();
    expect(c.error()).toContain('no coinciden');
  });

  it('un enlace vencido o ya usado muestra el error y ofrece uno nuevo', async () => {
    const err = new HttpErrorResponse({ status: 400, error: { error: { mensaje: 'El enlace no es valido o ya vencio.' } } });
    const { f, c } = await montar('viejo', { resetPassword: vi.fn(() => throwError(() => err)) });
    c.password.set('clave1234');
    c.confirmacion.set('clave1234');
    c.restablecer();
    f.detectChanges();
    expect(c.error()).toContain('vencio');
    expect((f.nativeElement as HTMLElement).querySelector('a[href="/auth/recuperar"]')).toBeTruthy();
  });
});
