import { formatearNumero, formatearVencimiento, franquicia, largoCvv, validarTarjeta } from './tarjeta';

describe('tarjeta (Front#90)', () => {
  it('Amex: detecta, agrupa 4-6-5 y exige CVV de 4', () => {
    expect(franquicia('378282246310005')).toBe('amex');
    expect(formatearNumero('378282246310005')).toBe('3782 822463 10005');
    expect(largoCvv('amex')).toBe(4);
    const e = validarTarjeta({ numero: '378282246310005', titular: 'Ana Pérez', vencimiento: '12/39', cvv: '123' });
    expect(e['cvv']).toContain('4 dígitos');
    expect(e['numero']).toBeUndefined();
  });

  it('Visa de a 4, vencida bajo su campo y MM/AA automático', () => {
    expect(formatearNumero('4111111111111111')).toBe('4111 1111 1111 1111');
    expect(formatearVencimiento('1220')).toBe('12/20');
    const e = validarTarjeta({ numero: '4111 1111 1111 1111', titular: 'Ana Pérez', vencimiento: '12/20', cvv: '123' });
    expect(e['vencimiento']).toBe('La tarjeta está vencida.');
    expect(Object.keys(e)).toEqual(['vencimiento']);
  });

  it('rechaza números mal tecleados y franquicias no aceptadas', () => {
    expect(validarTarjeta({ numero: '4111111111111112', titular: 'Ana Pérez', vencimiento: '12/39', cvv: '123' })['numero']).toContain('no es válido');
    expect(validarTarjeta({ numero: '6011111111111117', titular: 'Ana Pérez', vencimiento: '12/39', cvv: '123' })['numero']).toContain('Aceptamos');
  });
});
