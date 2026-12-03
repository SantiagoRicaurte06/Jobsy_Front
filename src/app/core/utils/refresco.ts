import { DestroyRef } from '@angular/core';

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
export function refrescarMientrasVisible(destroyRef: DestroyRef, cargar: () => void, cadaMs = 30_000): void {
  const alVolver = () => {
    if (!document.hidden) comoRefresco(cargar);
  };
  const temporizador = setInterval(alVolver, cadaMs);
  document.addEventListener('visibilitychange', alVolver);
  destroyRef.onDestroy(() => {
    clearInterval(temporizador);
    document.removeEventListener('visibilitychange', alVolver);
  });
}
