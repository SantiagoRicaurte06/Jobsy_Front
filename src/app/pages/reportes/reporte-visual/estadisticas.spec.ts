import { esDelMes } from './reporte-visual';
import { routes } from '../../../app.routes';

/** Front#101: estadísticas fuera de Soporte y «este mes» con año. */
describe('estadísticas del trabajador', () => {
  it('«este mes» no cuenta el mismo mes de otro año', () => {
    const hoy = new Date(2026, 11, 2);
    expect(esDelMes('2026-12-01T10:00:00', hoy)).toBe(true);
    expect(esDelMes('2025-12-01T10:00:00', hoy)).toBe(false);
    expect(esDelMes('2026-11-30T10:00:00', hoy)).toBe(false);
  });

  it('vive en /app/estadisticas, solo para empleados, y la ruta vieja redirige', () => {
    const app = routes.find((r) => r.path === 'app')!.children!;
    expect(app.find((r) => r.path === 'reportes/visual')?.redirectTo).toBe('estadisticas');
    expect(app.find((r) => r.path === 'estadisticas')?.canActivate?.length).toBe(1);
  });
});
