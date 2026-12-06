import { FechaHoraPipe, HoraPipe, HorarioPipe, horaDeInstante } from './hora.pipe';

/** Front#125: horas en 12 h y hora de Colombia. */
describe('formateadores de hora', () => {
  const hora = new HoraPipe();

  it('medianoche, mediodía y casos límite', () => {
    expect(hora.transform('00:00')).toBe('12 a. m.');
    expect(hora.transform('12:00')).toBe('12 p. m.');
    expect(hora.transform('12:30')).toBe('12:30 p. m.');
    expect(hora.transform('23:59')).toBe('11:59 p. m.');
    expect(hora.transform('08:00:00')).toBe('8 a. m.');
    expect(hora.transform('')).toBe('');
    expect(hora.transform('Por acordar')).toBe('Por acordar');
  });

  it('el horario crudo del MID sale en 12 h', () => {
    const h = new HorarioPipe();
    expect(h.transform('Lun, Mar, Mie, Jue, Vie, Sab · 06:00 a 18:00')).toBe('Lun, Mar, Mie, Jue, Vie, Sab · 6 a. m. – 6 p. m.');
    expect(h.transform('Según acuerdo')).toBe('Según acuerdo');
  });

  it('fecha y hora en hora de Colombia', () => {
    // 20:05 UTC = 3:05 p. m. en Colombia.
    expect(new FechaHoraPipe().transform('2026-12-04T20:05:00Z')).toMatch(/^4 dic\.? 2026, 3:05\s?p\.\s?m\.$/);
    expect(horaDeInstante('2026-12-04T05:00:00Z')).toMatch(/^12:00\s?a\.\s?m\.$/);
  });
});
