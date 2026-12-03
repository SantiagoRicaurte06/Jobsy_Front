import { nivelStock, STOCK_BAJO, STOCK_CRITICO } from './stock';

describe('nivelStock', () => {
  it('usa los mismos umbrales en todas las vistas', () => {
    expect(nivelStock(0)).toBe('critico');
    expect(nivelStock(STOCK_CRITICO)).toBe('critico');
    expect(nivelStock(STOCK_CRITICO + 1)).toBe('bajo');
    expect(nivelStock(STOCK_BAJO)).toBe('bajo');
    expect(nivelStock(STOCK_BAJO + 1)).toBe('ok');
  });
});
