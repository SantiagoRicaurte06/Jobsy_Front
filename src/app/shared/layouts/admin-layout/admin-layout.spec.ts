import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';

import { AdminLayoutComponent } from './admin-layout';

describe('AdminLayoutComponent', () => {
  let component: AdminLayoutComponent;
  let fixture: ComponentFixture<AdminLayoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminLayoutComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/** Front#104: el buscador de productos solo aparece en las vistas de tienda. */
describe('AdminLayoutComponent: buscador por ruta', () => {
  async function en(url: string): Promise<HTMLElement> {
    TestBed.resetTestingModule();
    const vacia = { path: '**', children: [] };
    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([vacia])],
    }).compileComponents();
    await TestBed.inject(Router).navigateByUrl(url);
    const f = TestBed.createComponent(AdminLayoutComponent);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('aparece en Productos, Inventario y Categorías', async () => {
    for (const u of ['/admin/productos', '/admin/inventario', '/admin/categorias?x=1']) {
      expect((await en(u)).querySelector('[role=search] input'), u).toBeTruthy();
    }
  });

  it('no aparece en Reportes, Auditoría ni el Tablero', async () => {
    for (const u of ['/admin/reportes', '/admin/auditoria', '/admin/dashboard']) {
      expect((await en(u)).querySelector('.buscador_marco_admin'), u).toBeNull();
    }
  });
});
