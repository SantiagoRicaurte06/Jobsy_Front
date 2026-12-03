import { TestBed } from '@angular/core/testing';
import { Route } from '@angular/router';
import { routes } from '../../../app.routes';
import { AccountPage } from './cuenta';

/** Front#99: la cuenta ya no tiene la pestaña Información y la hoja de vida es solo de empleados. */
describe('Front#99: rutas de cuenta y hoja de vida', () => {
  const app = routes.find((r) => r.path === 'app')!;
  const hijo = (p: string): Route => app.children!.find((r) => r.path === p)!;

  it('/app/cuenta e /app/cuenta/informacion llevan a Plan', () => {
    const cuenta = hijo('cuenta').children!;
    expect(cuenta.find((r) => r.path === '')?.redirectTo).toBe('plan');
    expect(cuenta.find((r) => r.path === 'informacion')?.redirectTo).toBe('plan');
  });

  it('la pestaña Información ya no se ofrece', () => {
    const c = TestBed.createComponent(AccountPage).componentInstance;
    expect(c.tabs.map((t) => t.path)).not.toContain('informacion');
  });

  it('/app/hoja-de-vida tiene guardia de rol', () => {
    expect(hijo('hoja-de-vida').canActivate?.length).toBeGreaterThan(0);
  });
});
