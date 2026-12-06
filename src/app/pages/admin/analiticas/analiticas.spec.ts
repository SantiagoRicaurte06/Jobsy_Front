import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AdminService, PeriodoAnaliticas } from '../../../core/services/admin.service';
import { AdminAnalyticsPage } from './analiticas';

describe('AdminAnalyticsPage', () => {
  it('pide datos al cambiar de periodo y muestra sus etiquetas (#102)', async () => {
    const pedidos: PeriodoAnaliticas[] = [];
    TestBed.configureTestingModule({
      imports: [AdminAnalyticsPage],
      providers: [{ provide: AdminService, useValue: {
        analiticas: (p: PeriodoAnaliticas) => {
          pedidos.push(p);
          const etiqueta = p === '12m' ? 'Dic 26' : '02/12';
          return of({ periodo: p, metricas: [{ clave: 'usuarios', etiqueta: 'Usuarios nuevos', valor: p === '12m' ? 40 : 3, variacion: null }],
            usuariosNuevos: [{ etiqueta, valor: 3 }], contrataciones: [], ciudades: [], topEmpleados: [] });
        },
      } }],
    });
    const f = TestBed.createComponent(AdminAnalyticsPage);
    await f.whenStable();
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('02/12');
    f.componentInstance.periodo.set('12m');
    await f.whenStable();
    f.detectChanges();
    expect(pedidos).toEqual(['30d', '12m']);
    expect(f.nativeElement.textContent).toContain('Dic 26');
    expect(f.nativeElement.textContent).toContain('40');
    expect(f.nativeElement.textContent).not.toContain('312');
  });

  // MID#89: una tasa sin denominador dice «Sin datos», nunca 0 % ni 100 %.
  it('muestra «Sin datos» y cómo se calcula cada métrica', async () => {
    TestBed.configureTestingModule({
      imports: [AdminAnalyticsPage],
      providers: [{ provide: AdminService, useValue: {
        analiticas: (p: PeriodoAnaliticas) => of({ periodo: p, metricas: [
          { clave: 'conversion_ofertas', etiqueta: 'Conversión de ofertas', valor: 0, unidad: '%', variacion: null, sinDatos: true, descripcion: 'Ofertas con contratación entre publicadas.' },
        ], usuariosNuevos: [], contrataciones: [], ciudades: [], topEmpleados: [] }),
      } }],
    });
    const f = TestBed.createComponent(AdminAnalyticsPage);
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.valor_metrica_analiticas')?.textContent).toBe('Sin datos');
    expect(el.querySelector('.como_metrica_analiticas')?.textContent).toContain('Ofertas con contratación');
  });
});
