import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { StepPersonalPage } from './paso-personal';

describe('StepPersonalPage', () => {
  let component: StepPersonalPage;
  let fixture: ComponentFixture<StepPersonalPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StepPersonalPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(StepPersonalPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Front#122: el paso 1 se guarda en el servidor antes de avanzar.
  it('guarda el paso en el servidor y luego avanza', () => {
    const http = TestBed.inject(HttpTestingController);
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.genero.set('Femenino');
    component.fechaNacimiento.set('1990-05-01');
    component.documento.set('1.234.567.890');
    component.next();
    expect(nav).not.toHaveBeenCalled();
    const req = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/perfil'));
    expect(req.request.body).toMatchObject({ documento: '1234567890', genero: 'Femenino' });
    req.flush({});
    expect(nav).toHaveBeenCalled();
  });
});
