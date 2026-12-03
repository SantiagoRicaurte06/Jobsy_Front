import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { SettingsPage } from './configuracion';

describe('SettingsPage', () => {
  let component: SettingsPage;
  let fixture: ComponentFixture<SettingsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('no ofrece una verificacion en dos pasos que el login no aplica (#89)', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[name="dobleFactor"]')).toBeNull();
    expect(el.textContent).not.toContain('Verificación en dos pasos');
  });

  it('solo muestra las preferencias de privacidad que tienen efecto (MID#49)', () => {
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    for (const sin of ['hvVisible', 'mostrarCorreo', 'mostrarTelefono', 'mostrarUbicacion']) {
      expect(el.querySelector(`[name="${sin}"]`)).toBeNull();
    }
    expect(el.querySelector('[name="perfilPublico"]')).not.toBeNull();
    expect(el.querySelector('[name="aparecerBusquedas"]')).not.toBeNull();
  });
});
