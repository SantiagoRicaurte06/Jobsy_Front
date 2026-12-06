import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { AvailabilityPage } from './disponibilidad';
import { configurar, sesionComo } from '../../../../testing/utilidades';

/** Front#124: la barra de guardar va al pie, fija, y avisa de cambios sin guardar. */
describe('Mi disponibilidad: barra de guardar', () => {
  afterEach(() => localStorage.clear());

  it('sin cambios deshabilita; con cambios avisa y habilita', () => {
    sesionComo('empleado');
    const http: HttpTestingController = configurar([AvailabilityPage]);
    const f = TestBed.createComponent(AvailabilityPage);
    f.detectChanges();
    http.match(() => true).forEach((r) => r.flush([]));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const boton = () => el.querySelector('.barra_guardar button') as HTMLButtonElement;
    expect(boton().disabled).toBe(true);
    expect(el.querySelector('.barra_guardar__aviso')).toBeNull();

    f.componentInstance.agregar('lun');
    f.detectChanges();
    expect(boton().disabled).toBe(false);
    expect(el.querySelector('.barra_guardar__aviso')?.textContent).toContain('cambios sin guardar');
  });
});
