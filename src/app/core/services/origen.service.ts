import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, UrlTree } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Pantallas a las que un detalle puede devolver, con el texto del enlace.
 * Lista blanca: cualquier otra ruta (o una entrada directa) vuelve a la lista general.
 */
const ORIGENES: [RegExp, string | ((esEmpleado: boolean) => string)][] = [
  [/^\/$/, 'Inicio'],
  [/^\/app\/inicio$/, 'Inicio'],
  [/^\/empleos$/, 'Todas las ofertas'],
  [/^\/empleados$/, 'Todas las personas'],
  [/^\/tienda$/, 'Tienda'],
  [/^\/tienda\/carrito$/, 'Carrito'],
  [/^\/app\/mis-postulaciones$/, 'Mis postulaciones'],
  [/^\/app\/mis-ofertas$/, 'Mis ofertas'],
  [/^\/app\/contrataciones$/, (esEmpleado) => (esEmpleado ? 'Mis trabajos' : 'Contrataciones')],
  [/^\/app\/guardados$/, 'Perfiles guardados'],
  [/^\/app\/pedidos$/, 'Mis pedidos'],
];

const ruta = (url: string) => url.split(/[?#]/)[0];

/** Texto del enlace de regreso para `url`, o null si no está en la lista blanca. */
export function textoOrigen(url: string | null, esEmpleado = false): string | null {
  if (!url || !url.startsWith('/') || url.startsWith('//')) return null;
  const encontrado = ORIGENES.find(([patron]) => patron.test(ruta(url)));
  if (!encontrado) return null;
  const texto = encontrado[1];
  return typeof texto === 'string' ? texto : texto(esEmpleado);
}

export interface DestinoVolver {
  destino: UrlTree;
  texto: string;
}

/** Recuerda la pantalla anterior para que los detalles vuelvan a ella con sus filtros. */
@Injectable({ providedIn: 'root' })
export class OrigenService {
  private router = inject(Router);
  private auth = inject(AuthService);
  private actual: string | null = null;
  /** URL de la pantalla anterior (con sus query params). Solo cambia al cambiar de ruta. */
  readonly anterior = signal<string | null>(null);

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      const url = (e as NavigationEnd).urlAfterRedirects;
      // Cambiar solo filtros o página no es cambiar de pantalla.
      if (this.actual !== null && ruta(this.actual) === ruta(url)) {
        this.actual = url;
        return;
      }
      this.anterior.set(this.actual);
      this.actual = url;
    });
  }

  /** Destino del enlace «volver»: el origen si es conocido; si no, `porDefecto`. */
  volver(porDefecto: string, textoPorDefecto: string) {
    return computed<DestinoVolver>(() => {
      const anterior = this.anterior();
      const texto = textoOrigen(anterior, this.auth.role() === 'empleado');
      return texto && anterior
        ? { destino: this.router.parseUrl(anterior), texto }
        : { destino: this.router.parseUrl(porDefecto), texto: textoPorDefecto };
    });
  }
}
