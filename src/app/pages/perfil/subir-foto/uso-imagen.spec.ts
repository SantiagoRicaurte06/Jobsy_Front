import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { UploadPhotoPage } from './subir-foto';

/** Front#79 AC-07: la autorización de uso de imagen es opcional; si se marca, se registra antes. */
describe('subir foto con autorización de uso de imagen', () => {
  let http: HttpTestingController;
  let c: UploadPhotoPage;
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UploadPhotoPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    c = TestBed.createComponent(UploadPhotoPage).componentInstance;
    c.archivo.set(new File(['x'], 'f.png', { type: 'image/png' }));
  });

  it('sin marcarla, la foto se sube sin aceptación', () => {
    c.subir();
    http.expectNone((r) => r.url.endsWith('/legal/aceptaciones'));
    http.expectOne((r) => r.url.endsWith('/perfil/foto'));
  });

  it('marcada, registra uso_imagen antes de subir', () => {
    c.autorizaImagen.set(true);
    c.subir();
    const acepta = http.expectOne((r) => r.url.endsWith('/legal/aceptaciones'));
    expect(acepta.request.body.aceptaciones[0].documento).toBe('uso_imagen');
    http.expectNone((r) => r.url.endsWith('/perfil/foto'));
    acepta.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne((r) => r.url.endsWith('/perfil/foto'));
  });
});
