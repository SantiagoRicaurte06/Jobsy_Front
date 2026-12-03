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
});
