import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Bloquea rutas que requieren sesion iniciada. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) return true;
  return router.createUrlTree(['/auth/login'], { queryParams: { redirect: state.url } });
};

/** Antes de postularse hay que terminar los pasos del registro. */
export const perfilCompletoGuard: CanActivateFn = () => {
  if (!inject(AuthService).perfilIncompleto()) return true;
  return inject(Router).createUrlTree(['/registro/checklist']);
};
