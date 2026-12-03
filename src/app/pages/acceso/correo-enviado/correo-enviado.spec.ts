import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { vi } from 'vitest';

import { AuthService } from '../../../core/services';
import { EmailSentPage } from './correo-enviado';

describe('EmailSentPage', () => {
  async function montar(email: string | null, reset = vi.fn(() => of(undefined))) {
    await TestBed.configureTestingModule({
      imports: [EmailSentPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { requestPasswordReset: reset } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(email ? { email } : {}) } } },
      ],
    }).compileComponents();
    const f = TestBed.createComponent(EmailSentPage);
    f.detectChanges();
    return { f, el: f.nativeElement as HTMLElement, reset };
  }

  it('no afirma que el correo se entregó', async () => {
    const { el } = await montar('ana@x.co');
    expect(el.textContent).toContain('Si hay una cuenta con');
    expect(el.textContent).not.toContain('Correo enviado');
  });

  it('«Enviar de nuevo» reenvía al mismo correo sin salir de la pantalla', async () => {
    const { f, el, reset } = await montar('ana@x.co');
    (el.querySelector('.correo-enviado__reenviar') as HTMLButtonElement).click();
    f.detectChanges();
    expect(reset).toHaveBeenCalledWith('ana@x.co');
    expect(el.querySelector('[role=status]')?.textContent).toContain('enlace nuevo');
  });

  it('muestra el error si el reenvío falla', async () => {
    const { f, el } = await montar('ana@x.co', vi.fn(() => throwError(() => new HttpErrorResponse({ status: 429 }))));
    (el.querySelector('.correo-enviado__reenviar') as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('[role=alert]')).toBeTruthy();
  });

  it('sin correo en la URL ofrece pedir el enlace', async () => {
    const { el } = await montar(null);
    expect(el.querySelector('.correo-enviado__reenviar')).toBeNull();
    expect(el.querySelector('a[href="/auth/recuperar"]')).toBeTruthy();
  });
});
