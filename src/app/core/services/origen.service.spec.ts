import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { OrigenService, textoOrigen } from './origen.service';

@Component({ template: '' })
class Vacio {}

describe('textoOrigen', () => {
  it('reconoce las pantallas de origen con sus filtros', () => {
    expect(textoOrigen('/app/mis-postulaciones?estado=rechazada')).toBe('Mis postulaciones');
    expect(textoOrigen('/empleos?ciudad=Bogota&page=2')).toBe('Todas las ofertas');
    expect(textoOrigen('/app/contrataciones', true)).toBe('Mis trabajos');
    expect(textoOrigen('/app/contrataciones', false)).toBe('Contrataciones');
  });

  it('rechaza rutas fuera de la lista blanca o externas', () => {
    expect(textoOrigen(null)).toBeNull();
    expect(textoOrigen('/auth/login')).toBeNull();
    expect(textoOrigen('/empleos/6/postularme')).toBeNull();
    expect(textoOrigen('https://externo.com/empleos')).toBeNull();
    expect(textoOrigen('//externo.com/empleos')).toBeNull();
  });
});

describe('OrigenService', () => {
  const rutas = [
    { path: 'app/mis-postulaciones', component: Vacio },
    { path: 'empleos', component: Vacio },
    { path: 'empleos/:id', component: Vacio },
  ];

  function crear() {
    TestBed.configureTestingModule({
      providers: [provideRouter(rutas), provideHttpClient(), provideHttpClientTesting()],
    });
    const origen = TestBed.inject(OrigenService);
    return { origen, router: TestBed.inject(Router) };
  }

  it('vuelve a Mis postulaciones con el filtro activo', async () => {
    const { origen, router } = crear();
    const volver = origen.volver('/empleos', 'Todas las ofertas');
    await router.navigateByUrl('/app/mis-postulaciones');
    await router.navigateByUrl('/app/mis-postulaciones?estado=rechazada');
    await router.navigateByUrl('/empleos/6');
    expect(volver().texto).toBe('Mis postulaciones');
    expect(router.serializeUrl(volver().destino)).toBe('/app/mis-postulaciones?estado=rechazada');
  });

  it('va a la lista general si se entró directo', async () => {
    const { origen, router } = crear();
    const volver = origen.volver('/empleos', 'Todas las ofertas');
    await router.navigateByUrl('/empleos/6');
    expect(volver().texto).toBe('Todas las ofertas');
    expect(router.serializeUrl(volver().destino)).toBe('/empleos');
  });
});
