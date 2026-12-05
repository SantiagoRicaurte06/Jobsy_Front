import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../core/services';
import { User } from '../../../core/models';
import { VerificarCorreoComponent } from './verificar-correo';

// MID#78: el aviso aparece sin verificar y desaparece al canjear el código.
describe('VerificarCorreoComponent', () => {
  function montar(correoVerificado: boolean | undefined, confirmar = vi.fn(() => of(undefined))) {
    const user = signal<User | null>({ id: '3', nombre: 'Ana', apellido: 'P', email: 'ana@x.co', rol: 'empleado', verificado: false, fechaRegistro: '', correoVerificado });
    const auth = { user, confirmarCorreo: confirmar, enviarCodigoCorreo: vi.fn(() => of(undefined)), actualizarUsuario: (u: User) => user.set(u) };
    TestBed.configureTestingModule({ imports: [VerificarCorreoComponent], providers: [{ provide: AuthService, useValue: auth }] });
    const f = TestBed.createComponent(VerificarCorreoComponent);
    f.detectChanges();
    return { f, c: f.componentInstance, confirmar };
  }

  it('sin verificar muestra el aviso y al canjear lo quita', () => {
    const { f, c, confirmar } = montar(false);
    expect((f.nativeElement as HTMLElement).textContent).toContain('Verifica tu correo');
    c.codigo.set('123456');
    c.confirmar();
    f.detectChanges();
    expect(confirmar).toHaveBeenCalledWith('123456');
    expect(c.pendiente()).toBe(false);
  });

  it('muestra el mensaje del servidor si el código falla', () => {
    const err = new HttpErrorResponse({ status: 400, error: { error: { mensaje: 'Código incorrecto. Te quedan 4 intentos.' } } });
    const { c } = montar(false, vi.fn(() => throwError(() => err)));
    c.codigo.set('999999');
    c.confirmar();
    expect(c.error()).toContain('Te quedan 4');
    expect(c.pendiente()).toBe(true);
  });

  it('verificada no muestra nada', () => {
    const { f } = montar(true);
    expect((f.nativeElement as HTMLElement).textContent?.trim()).toBe('');
  });
});
