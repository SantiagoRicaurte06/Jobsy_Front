import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { EmployeeCardComponent } from './employee-card';
import { MOCK_EMPLOYEES } from '../../../mocks';

describe('EmployeeCardComponent', () => {
  let component: EmployeeCardComponent;
  let fixture: ComponentFixture<EmployeeCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeCardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(EmployeeCardComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('employee', MOCK_EMPLOYEES[0]);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // MID#73: con servicios pero sin reseñas no se pinta un promedio.
  it('sin reseñas no muestra calificación', async () => {
    fixture.componentRef.setInput('employee', { ...MOCK_EMPLOYEES[0], calificacion: 4.7, totalResenas: 0, totalServicios: 3 });
    fixture.detectChanges();
    const nota = (fixture.nativeElement as HTMLElement).querySelector('.nota_persona')!.textContent!;
    expect(nota).toContain('Sin reseñas todavía');
    expect(nota).not.toContain('4.7');
  });
});
