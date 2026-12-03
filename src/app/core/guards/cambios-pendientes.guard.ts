import { CanDeactivateFn } from '@angular/router';

/** Pantalla con un formulario que sabe si tiene cambios sin guardar. */
export interface ConCambiosPendientes {
  hayCambios: () => boolean;
}

/** Pregunta antes de salir de una pantalla con cambios sin guardar (Jobsy_Front#97). */
export const cambiosPendientesGuard: CanDeactivateFn<ConCambiosPendientes> = (c) =>
  !c?.hayCambios?.() || window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?');
