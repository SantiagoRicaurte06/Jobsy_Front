import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { seguirCambios } from './cambios';
import { cambiosPendientesGuard } from '../guards/cambios-pendientes.guard';

describe('seguirCambios', () => {
  it('sin cambios, con cambios y limpio tras marcar; tambien con objetos mutados', () => {
    const lista = signal([{ hora: '08:00' }]);
    const c = TestBed.runInInjectionContext(() => seguirCambios(() => lista()));
    expect(c.hayCambios()).toBe(false); // antes de cargar
    c.marcar();
    expect(c.hayCambios()).toBe(false);
    lista()[0].hora = '09:00'; // como hace [(ngModel)] sobre el objeto
    expect(c.hayCambios()).toBe(true);
    c.marcar();
    expect(c.hayCambios()).toBe(false);
  });

  it('el guard solo pregunta si hay cambios', () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const correr = (h: boolean) => TestBed.runInInjectionContext(() =>
      cambiosPendientesGuard({ hayCambios: () => h }, null as never, null as never, null as never));
    expect(correr(false)).toBe(true);
    expect(correr(true)).toBe(false);
    expect(confirmar).toHaveBeenCalledTimes(1);
  });
});
