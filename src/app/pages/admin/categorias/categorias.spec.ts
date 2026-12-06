import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { signal } from '@angular/core';
import { vi } from 'vitest';
import { AdminStore } from '../../../core/services';
import { Category } from '../../../core/models';
import { AdminCategoriesPage } from './categorias';

describe('AdminCategoriesPage', () => {
  let component: AdminCategoriesPage;
  let fixture: ComponentFixture<AdminCategoriesPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminCategoriesPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminCategoriesPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('AdminCategoriesPage: borrar con productos', () => {
  const cats: Category[] = [
    { id: '1', nombre: 'Aseo', slug: 'aseo', cantidadProductos: 2 },
    { id: '2', nombre: 'Cocina', slug: 'cocina', cantidadProductos: 0 },
  ];
  const store = { categories: signal(cats), deleteCategory: vi.fn() };

  async function abrirDialogo() {
    await TestBed.configureTestingModule({
      imports: [AdminCategoriesPage],
      providers: [{ provide: AdminStore, useValue: store }],
    }).compileComponents();
    const fixture = TestBed.createComponent(AdminCategoriesPage);
    fixture.componentInstance.pedirBorrado(cats[0]);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('exige elegir a dónde mover los productos antes de borrar', async () => {
    const fixture = await abrirDialogo();
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('.admin-categorias__danger-btn');
    expect(boton.disabled).toBe(true);
    fixture.componentInstance.confirmarBorrado();
    expect(store.deleteCategory).not.toHaveBeenCalled();
    // Solo se ofrecen las otras categorías.
    const opciones = [...fixture.nativeElement.querySelectorAll('#mover-productos option')].map((o: HTMLOptionElement) => o.textContent?.trim());
    expect(opciones).toEqual(['Elige una categoría', 'Cocina']);
  });

  it('mueve los productos a la categoría elegida y borra', async () => {
    const fixture = await abrirDialogo();
    fixture.componentInstance.moverA.set('2');
    fixture.componentInstance.confirmarBorrado();
    expect(store.deleteCategory).toHaveBeenCalledWith('1', '2', expect.any(Function));
  });
});
