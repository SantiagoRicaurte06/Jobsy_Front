import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { EmployeeService, JobService } from '../../../core/services';
import { EmployeeSearchPage } from './buscar-empleados';
import { JobSearchPage } from '../../empleos/buscar-empleos/buscar-empleos';

const vacia = { items: [], total: 0, page: 1, pageSize: 9, hasMore: false };

describe('Buscadores: los filtros los aplica el MID (MID#57)', () => {
  it('empleados envía oficio, días y horas, y pide la página, no una muestra de 50', async () => {
    const llamadas: unknown[][] = [];
    TestBed.configureTestingModule({
      imports: [EmployeeSearchPage],
      providers: [provideRouter([{ path: 'empleados', component: EmployeeSearchPage }]), { provide: EmployeeService, useValue: {
        list: (...a: unknown[]) => { llamadas.push(a); return of(vacia); },
        oficios: () => of(['Cocina']),
      } }],
    });
    await TestBed.inject(Router).navigateByUrl('/empleados?oficio=Cocina&dias=lun,mar&horas=6&page=2');
    const f = TestBed.createComponent(EmployeeSearchPage);
    await f.whenStable();
    const [, page, size, filtros] = llamadas.at(-1)!;
    expect(page).toBe(2);
    expect(size).toBe(9);
    expect({ ...(filtros as object), dias: String((filtros as { dias: string }).dias).toLowerCase() }).toEqual({ oficio: 'Cocina', dias: 'lun,mar', horas: 6 });
  });

  it('ofertas envía oficio y días al MID', async () => {
    const llamadas: unknown[][] = [];
    TestBed.configureTestingModule({
      imports: [JobSearchPage],
      providers: [provideRouter([{ path: 'empleos', component: JobSearchPage }]),
        { provide: JobService, useValue: { list: (...a: unknown[]) => { llamadas.push(a); return of(vacia); } } },
        { provide: EmployeeService, useValue: { oficios: () => of([]) } }],
    });
    await TestBed.inject(Router).navigateByUrl('/empleos?oficio=Cocina&dias=sab,dom');
    const f = TestBed.createComponent(JobSearchPage);
    await f.whenStable();
    const [filtros, page, size] = llamadas.at(-1)! as [Record<string, unknown>, number, number];
    expect(filtros['oficio']).toBe('Cocina');
    expect(String(filtros['dias']).toLowerCase()).toBe('sab,dom');
    expect([page, size]).toEqual([1, 9]);
  });
});
