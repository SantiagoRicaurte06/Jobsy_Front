import { HttpErrorResponse } from '@angular/common/http';
import { camposDe, mensajeDe } from './errores';

const err = (status: number, error?: unknown) => new HttpErrorResponse({ status, error });

describe('errores del MID', () => {
  it('usa el mensaje y los campos del MID', () => {
    const e = err(400, { error: { codigo: 'VALIDACION', mensaje: 'Revisa la franja', campos: { 'franjas[2].horaFin': 'Antes del inicio' } } });
    expect(mensajeDe(e, 'x')).toBe('Revisa la franja');
    expect(camposDe(e)).toEqual({ 'franjas[2].horaFin': 'Antes del inicio' });
  });

  it('distingue sin conexión, permisos, límite y servidor', () => {
    expect(mensajeDe(err(0))).toContain('conexión');
    expect(mensajeDe(err(403))).toContain('permiso');
    expect(mensajeDe(err(429))).toContain('Demasiados');
    expect(mensajeDe(err(502))).toContain('servidor');
    expect(mensajeDe(err(400), 'Por defecto')).toBe('Por defecto');
    expect(camposDe(err(500))).toEqual({});
  });
});
