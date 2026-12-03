import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { EmployeeService, SettingsService } from '../services';
import { AvailabilityPage } from '../../pages/perfil/disponibilidad/disponibilidad';
import { SettingsPage } from '../../pages/configuracion/configuracion/configuracion';

describe('Guardar solo con cambios y sin envíos dobles (Front#97)', () => {
  it('Disponibilidad: deshabilitado sin cambios, habilitado al cambiar y limpio tras guardar', () => {
    const franjas = [{ dia: 'Lun', horaInicio: '08:00', horaFin: '12:00' }];
    TestBed.configureTestingModule({ providers: [{ provide: EmployeeService, useValue: {
      myAvailability: () => of(franjas.map((f) => ({ ...f }))),
      setMyAvailability: (l: unknown) => of(l),
    } }] });
    const f = TestBed.createComponent(AvailabilityPage);
    f.detectChanges();
    const boton = () => f.nativeElement.querySelector('.encabezado_seccion button') as HTMLButtonElement;
    expect(boton().disabled).toBe(true);
    f.componentInstance.cambiar(f.componentInstance.franjas()[0], 'horaFin', '13:00');
    f.detectChanges();
    expect(boton().disabled).toBe(false);
    f.componentInstance.guardar();
    f.detectChanges();
    expect(boton().disabled).toBe(true);
  });

  it('Configuración: doble clic en «Cambiar contraseña» manda una sola petición', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const settings = TestBed.inject(SettingsService);
    const pendiente = new Subject<void>();
    const llamadas = vi.spyOn(settings, 'changePassword').mockReturnValue(pendiente);
    const c = TestBed.createComponent(SettingsPage).componentInstance;
    c.passwordActual.set('Vieja2026');
    c.passwordNueva.set('Nueva2026x');
    c.passwordConfirm.set('Nueva2026x');
    c.cambiarPassword();
    c.cambiarPassword();
    expect(llamadas).toHaveBeenCalledTimes(1);
    pendiente.error(new HttpErrorResponse({ status: 400 }));
    expect(c.cambiandoPassword()).toBe(false);
  });
});

