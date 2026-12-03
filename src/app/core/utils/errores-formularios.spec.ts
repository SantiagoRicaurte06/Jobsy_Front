import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { EmployeeService, RegistrationService } from '../services';
import { CreateAccountPage } from '../../pages/registro/crear-cuenta/crear-cuenta';
import { AvailabilityPage } from '../../pages/perfil/disponibilidad/disponibilidad';

describe('Errores junto a cada campo (Front#88)', () => {
  it('crear cuenta señala cada campo vacío en vez de «Completa todos los campos»', async () => {
    TestBed.configureTestingModule({ imports: [CreateAccountPage], providers: [provideRouter([]), RegistrationService] });
    const f = TestBed.createComponent(CreateAccountPage);
    f.componentInstance.submit();
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('#e-nombre')?.textContent).toContain('nombre');
    expect(el.querySelector('#e-email')?.textContent).toContain('correo');
    expect(el.querySelector('#nombre')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.textContent).not.toContain('Completa todos los campos');
  });

  it('disponibilidad pinta bajo la franja el error que devuelve el MID', () => {
    const franjas = [{ dia: 'Lun', horaInicio: '08:00', horaFin: '12:00' }, { dia: 'Mar', horaInicio: '08:00', horaFin: '12:00' }];
    TestBed.configureTestingModule({ providers: [{ provide: EmployeeService, useValue: {
      myAvailability: () => of(franjas),
      setMyAvailability: () => throwError(() => new HttpErrorResponse({ status: 400,
        error: { error: { codigo: 'VALIDACION', mensaje: 'Revisa', campos: { 'franjas[1].horaInicio': 'Turno repetido' } } } })),
    } }] });
    const c = TestBed.createComponent(AvailabilityPage).componentInstance;
    c.ngOnInit();
    c.guardar();
    expect(c.errorDe(c.franjas()[1])).toBe('Turno repetido');
    expect(c.errorDe(c.franjas()[0])).toBeNull();
  });
});
