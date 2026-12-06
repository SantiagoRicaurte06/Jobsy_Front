import { TestBed } from '@angular/core/testing';
import { AvisosService } from './avisos.service';

/** Front#127: cola de avisos. */
describe('AvisosService', () => {
  let s: AvisosService;
  beforeEach(() => {
    vi.useFakeTimers();
    s = TestBed.inject(AvisosService);
  });
  afterEach(() => vi.useRealTimers());

  it('apila dos avisos que expiran por separado', () => {
    s.exito('Uno');
    vi.advanceTimersByTime(2000);
    s.exito('Dos');
    expect(s.avisos().map((a) => a.texto)).toEqual(['Uno', 'Dos']);
    vi.advanceTimersByTime(2100);
    expect(s.avisos().map((a) => a.texto)).toEqual(['Dos']);
    vi.advanceTimersByTime(2000);
    expect(s.avisos()).toEqual([]);
  });

  it('deduplica el mismo texto en poco tiempo y muestra 3 como máximo', () => {
    s.info('Igual');
    s.info('Igual');
    expect(s.avisos().length).toBe(1);
    s.info('B');
    s.info('C');
    s.info('D');
    expect(s.avisos().map((a) => a.texto)).toEqual(['B', 'C', 'D']);
    vi.advanceTimersByTime(2000);
    s.info('Igual');
    expect(s.avisos().at(-1)?.texto).toBe('Igual');
  });

  it('un error dura más y se puede cerrar a mano', () => {
    s.error('Falló');
    vi.advanceTimersByTime(5000);
    expect(s.avisos().length).toBe(1);
    s.cerrar(s.avisos()[0].id);
    expect(s.avisos()).toEqual([]);
  });
});
