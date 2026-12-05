import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Product } from '../../../core/models';
import { provideRouter } from '@angular/router';

import { AdminProductsPage } from './productos';

describe('AdminProductsPage', () => {
  let component: AdminProductsPage;
  let fixture: ComponentFixture<AdminProductsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminProductsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminProductsPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // MID#76: hacer principal manda la lista reordenada y aplica lo que devuelve el servidor.
  it('ordenar imágenes manda la lista final y valida los archivos antes de subir', () => {
    const http = TestBed.inject(HttpTestingController);
    const p = { id: '7', nombre: 'Escoba', imagenes: ['a.jpg', 'b.jpg'] } as Product;
    component.editar(p);
    component.moverImagen(1, 0);
    expect(component.imagenes()).toEqual(['b.jpg', 'a.jpg']);
    const req = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/admin/productos/7/imagenes'));
    expect(req.request.body).toEqual({ imagenes: ['b.jpg', 'a.jpg'] });
    req.flush({ ...p, imagenes: ['b.jpg', 'a.jpg'], imagenUrl: 'b.jpg' });

    const svg = new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' });
    const input = { files: [svg], value: 'x' } as unknown as HTMLInputElement;
    component.subirImagenes(input);
    expect(component.errorImagenes()).toContain('JPG, PNG o WEBP');
    http.expectNone((r) => r.method === 'POST');
  });
});
