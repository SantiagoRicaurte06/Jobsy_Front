import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RegistrationService } from '../services/registration.service';

/**
 * Un paso del registro solo se abre si los anteriores estan completos; si no,
 * lleva al primero pendiente (Jobsy_Front#94). Antes se podia entrar por URL
 * y terminar enviando datos vacios.
 */
export const pasoRegistroGuard = (paso: number): CanActivateFn => () => {
  const pendiente = inject(RegistrationService).pasoPendiente(paso);
  return pendiente ? inject(Router).parseUrl(pendiente) : true;
};
