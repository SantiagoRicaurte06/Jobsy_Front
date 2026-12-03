import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { UserRole } from '../app/core/models';

/** Utilidades comunes de las pruebas de comportamiento (Front#105). */

/** Sesion simulada con el rol pedido; llamar antes de crear servicios. */
export function sesionComo(rol: UserRole, id = '5'): void {
  localStorage.setItem('jobsy_session', JSON.stringify({
    token: 'mock', user: { id, rol, nombre: 'Prueba', apellido: 'Demo', email: `${rol}@x.co` },
  }));
}

/** TestBed con HttpClient de pruebas y router vacio; devuelve el controlador HTTP. */
export function configurar(imports: unknown[] = []): HttpTestingController {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: imports as never[],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
  });
  return TestBed.inject(HttpTestingController);
}

/** Cuerpo de error con el formato del MID. */
export function errorMid(mensaje: string, campos?: Record<string, string>) {
  return { success: false, error: { mensaje, ...(campos ? { campos } : {}) } };
}
