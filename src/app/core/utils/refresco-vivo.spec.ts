import { DestroyRef } from '@angular/core';
import { Subject } from 'rxjs';
import { refrescarMientrasVisible } from './refresco';

/** MID#86: los avisos en vivo recargan la vista y apagan el sondeo. */
describe('refrescarMientrasVisible con avisos en vivo', () => {
  afterEach(() => vi.useRealTimers());

  it('agrupa avisos seguidos y no sondea mientras hay conexión', () => {
    vi.useFakeTimers();
    let alDestruir = () => {};
    const destroyRef = { onDestroy: (fn: () => void) => { alDestruir = fn; return () => {}; } } as unknown as DestroyRef;
    const avisos = new Subject<unknown>();
    let conectado = true;
    const cargar = vi.fn();
    refrescarMientrasVisible(destroyRef, cargar, 1_000, { avisos, conectado: () => conectado });

    vi.advanceTimersByTime(3_000);
    expect(cargar).not.toHaveBeenCalled();

    avisos.next(1);
    avisos.next(2);
    avisos.next(3);
    vi.advanceTimersByTime(300);
    expect(cargar).toHaveBeenCalledTimes(1);

    conectado = false;
    vi.advanceTimersByTime(1_000);
    expect(cargar).toHaveBeenCalledTimes(2);

    alDestruir();
    avisos.next(4);
    vi.advanceTimersByTime(5_000);
    expect(cargar).toHaveBeenCalledTimes(2);
  });
});
