import { DestroyRef } from '@angular/core';
import { Observable, debounceTime } from 'rxjs';

let refrescando = false;

/** Si la peticion en curso la lanzo un refresco automatico (MID#39). */
export function esRefresco(): boolean {
  return refrescando;
}

/**
 * Ejecuta `fn` marcando como automaticas las peticiones que lanza: el
 * interceptor les pone `X-Jobsy-Refresco: 1` y el MID no las lleva a la
 * bitacora. Funciona porque HttpClient pasa por los interceptores al
 * suscribirse, dentro de `fn`.
 */
export function comoRefresco(fn: () => void): void {
  refrescando = true;
  try {
    fn();
  } finally {
    refrescando = false;
  }
}

/**
 * Vuelve a cargar los datos de una pantalla mientras esta abierta: cada
 * `cadaMs` y al volver a la pestana, nunca con la pestana oculta.
 *
 * Las pantallas cargaban una sola vez al entrar, asi que un cambio hecho por
 * la otra parte (una postulacion aceptada, un pedido enviado) solo se veia
 * recargando la pagina. Se detiene al destruirse la pantalla (`destroyRef`).
 */
export function refrescarMientrasVisible(destroyRef: DestroyRef, cargar: () => void, cadaMs = 30_000, vivo?: Vivo): void {
  const alVolver = () => {
    if (!document.hidden) comoRefresco(cargar);
  };
  // Con el flujo en vivo conectado, el sondeo sobra: queda de respaldo (MID#86).
  const temporizador = setInterval(() => {
    if (!vivo?.conectado()) alVolver();
  }, cadaMs);
  // Varios avisos seguidos (p. ej. tres postulaciones) son una sola recarga.
  const sub = vivo?.avisos.pipe(debounceTime(300)).subscribe(alVolver);
  document.addEventListener('visibilitychange', alVolver);
  destroyRef.onDestroy(() => {
    clearInterval(temporizador);
    sub?.unsubscribe();
    document.removeEventListener('visibilitychange', alVolver);
  });
}

/** Avisos en vivo de los recursos de una vista (EventosService.vivo). */
export interface Vivo {
  avisos: Observable<unknown>;
  conectado: () => boolean;
}
