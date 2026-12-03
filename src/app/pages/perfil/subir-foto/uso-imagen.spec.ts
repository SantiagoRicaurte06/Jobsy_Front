import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { UploadPhotoPage } from './subir-foto';

/** Front#79: sin la autorización de uso de imagen no se sube; con ella, se registra antes. */
describe('subir foto con autorización de uso de imagen', () => {
  it('bloquea sin casilla y registra la aceptación antes de subir', () => {
    TestBed.configureTestingModule({
      imports: [UploadPhotoPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const c = TestBed.createComponent(UploadPhotoPage).componentInstance;
    c.archivo.set(new File(['x'], 'f.png', { type: 'image/png' }));
    c.subir();
    http.expectNone(() => true);
    expect(c.error()).toContain('autorización');

    c.autorizaImagen.set(true);
    c.subir();
    const acepta = http.expectOne((r) => r.url.endsWith('/legal/aceptaciones'));
    expect(acepta.request.body.aceptaciones[0].documento).toBe('uso_imagen');
    http.expectNone((r) => r.url.endsWith('/perfil/foto'));
    acepta.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne((r) => r.url.endsWith('/perfil/foto'));
  });
});
