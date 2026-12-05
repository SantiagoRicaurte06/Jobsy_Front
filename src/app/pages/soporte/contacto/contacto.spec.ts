import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ContactPage } from './contacto';

describe('ContactPage', () => {
  let component: ContactPage;
  let fixture: ComponentFixture<ContactPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ContactPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // MID#77: sin sesión se envía al MID y solo se confirma con respuesta exitosa.
  function llenar() {
    component.nombre.set('Ana Pérez');
    component.correo.set('ana@x.co');
    component.mensaje.set('Necesito ayuda con mi cuenta.');
  }

  it('sin sesión envía al MID y confirma al responder', () => {
    const http = TestBed.inject(HttpTestingController);
    llenar();
    component.enviar();
    expect(component.enviado()).toBe(false);
    const req = http.expectOne((r) => r.url.endsWith('/soporte/contacto'));
    expect(req.request.body).toMatchObject({ nombre: 'Ana Pérez', sitio: '' });
    req.flush({ enviado: true }, { status: 202, statusText: 'Accepted' });
    expect(component.enviado()).toBe(true);
  });

  it('si el servidor falla no dice «enviado»', () => {
    const http = TestBed.inject(HttpTestingController);
    llenar();
    component.enviar();
    http.expectOne((r) => r.url.endsWith('/soporte/contacto')).flush(
      { error: { codigo: 'NO_DISPONIBLE', mensaje: 'El formulario de contacto no está disponible' } },
      { status: 503, statusText: 'Unavailable' },
    );
    expect(component.enviado()).toBe(false);
    expect(component.error()).toContain('no está disponible');
  });
});
