import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';
import { esRefresco } from '../utils/refresco';

const CLAVE_DISPOSITIVO = 'jobsy.dispositivo';

/**
 * Id aleatorio de este navegador, para la bitacora de auditoria del servidor.
 * El navegador no deja leer la MAC del equipo; esto es lo mas cercano.
 */
function idDispositivo(): string {
  try {
    let id = localStorage.getItem(CLAVE_DISPOSITIVO);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(CLAVE_DISPOSITIVO, id);
    }
    return id;
  } catch {
    return '';
  }
}

/** Adjunta el token JWT y el id de dispositivo a cada peticion al middleware. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  const token = inject(AuthService).token;
  const headers: Record<string, string> = {};
  const dispositivo = idDispositivo();
  if (dispositivo) headers['X-Dispositivo'] = dispositivo;
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // Consultas automaticas: fuera de la bitacora del MID (MID#39).
  if (req.method === 'GET' && esRefresco()) headers['X-Jobsy-Refresco'] = '1';

  return next(req.clone({ setHeaders: headers }));
};
