import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SettingsService } from '../../../core/services';
import { SettingsPage } from './configuracion';

/** Front#124: el guardar de Configuración vive en la barra fija y avisa de cambios. */
describe('Configuración: barra de guardar fija', () => {
  it('deshabilitada sin cambios; con cambios avisa y se habilita', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const settings = TestBed.inject(SettingsService);
    const f = TestBed.createComponent(SettingsPage);
    vi.spyOn(settings, 'load').mockReturnValue(of({ ...f.componentInstance.valores() }));
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const boton = () => el.querySelector('.barra_guardar button') as HTMLButtonElement;
    expect(boton().textContent).toContain('Guardar cambios');
    expect(boton().disabled).toBe(true);
    expect(el.querySelector('.barra_guardar__aviso')).toBeNull();

    const v = f.componentInstance.valores();
    const campo = Object.keys(v).find((k) => typeof (v as never)[k] === 'boolean') as keyof typeof v;
    f.componentInstance.set(campo, !v[campo] as never);
    f.detectChanges();
    expect(boton().disabled).toBe(false);
    expect(el.querySelector('.barra_guardar__aviso')?.textContent).toContain('cambios sin guardar');
  });
});
