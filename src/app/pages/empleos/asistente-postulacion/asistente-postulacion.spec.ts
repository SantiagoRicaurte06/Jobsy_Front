import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ApplyWizardPage } from './asistente-postulacion';

describe('ApplyWizardPage', () => {
  let component: ApplyWizardPage;
  let fixture: ComponentFixture<ApplyWizardPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApplyWizardPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ApplyWizardPage);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // MID#82: postularse acepta las condiciones de la oferta; no viaja tarifa ni horario.
  it('envía solo mensaje y días', () => {
    const http = TestBed.inject(HttpTestingController);
    component.dias.set(['Lun']);
    component.mensaje.set('Tengo experiencia en limpieza y cocina.');
    component.aceptaCondiciones.set(true);
    component.submit();
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/postulaciones'));
    expect(req.request.body).toEqual({ jobId: '1', mensaje: 'Tengo experiencia en limpieza y cocina.', dias: ['Lun'] });
  });
});
