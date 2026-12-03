import { DestroyRef, inject } from '@angular/core';

/**
 * Cambios pendientes de un formulario (Jobsy_Front#97): instantanea del estado
 * al cargar o al guardar, comparada con el actual.
 *
 * `hayCambios` es una funcion y no un computed: hay formularios que editan
 * objetos dentro de un signal con [(ngModel)] (Hoja de vida) y un computed no
 * se enteraria. La plantilla la reevalua en cada deteccion de cambios.
 *
 * Llamar en el constructor (usa inject). `marcar()` tras cargar y tras guardar
 * con exito, con los datos ya devueltos por el servidor.
 */
export function seguirCambios(valor: () => unknown): { hayCambios: () => boolean; marcar: () => void } {
  let base: string | null = null;
  const hayCambios = () => base !== null && JSON.stringify(valor()) !== base;
  // Cerrar la pestana o recargar con cambios: el navegador pregunta.
  if (typeof window !== 'undefined') {
    const alSalir = (e: BeforeUnloadEvent) => {
      if (hayCambios()) e.preventDefault();
    };
    window.addEventListener('beforeunload', alSalir);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('beforeunload', alSalir));
  }
  return { hayCambios, marcar: () => (base = JSON.stringify(valor())) };
}
