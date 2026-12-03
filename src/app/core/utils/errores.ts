import { HttpErrorResponse } from '@angular/common/http';

/**
 * Lectura unica de los errores del MID (Jobsy_Front#88).
 *
 * El MID responde `{ error: { codigo, mensaje, campos? } }`. Antes cada pantalla
 * leia `err?.error?.error?.mensaje` a mano y nadie leia `campos`.
 */
interface ErrorMid {
  codigo?: string;
  mensaje?: string;
  campos?: Record<string, string>;
}

function cuerpo(err: unknown): ErrorMid | undefined {
  return (err as HttpErrorResponse | undefined)?.error?.error as ErrorMid | undefined;
}

/** Texto para el usuario: el del MID si lo hay; si no, uno segun el tipo de fallo. */
export function mensajeDe(err: unknown, porDefecto = 'Algo salió mal. Inténtalo de nuevo.'): string {
  const m = cuerpo(err)?.mensaje;
  if (m) return m;
  switch ((err as HttpErrorResponse | undefined)?.status) {
    case 0: return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
    case 401: return 'Tu sesión venció. Inicia sesión de nuevo.';
    case 403: return 'No tienes permiso para hacer esto.';
    case 404: return 'No encontramos lo que buscas.';
    case 409: return 'No se pudo completar: el dato cambió o ya existe.';
    case 429: return 'Demasiados intentos. Espera un momento.';
  }
  const s = (err as HttpErrorResponse | undefined)?.status ?? 0;
  return s >= 500 ? 'El servidor tuvo un problema. Inténtalo en unos minutos.' : porDefecto;
}

/** Errores por campo que devolvio el MID: { 'franjas[2].horaFin': '...' }. */
export function camposDe(err: unknown): Record<string, string> {
  return { ...(cuerpo(err)?.campos ?? {}) };
}

/**
 * Lleva el foco al primer campo con error, para teclado y lector de pantalla.
 * Busca por id; con `ids` se traduce el nombre del campo del MID al id del input.
 */
export function enfocarPrimerError(campos: Record<string, string | null | undefined>, ids: Record<string, string> = {}): void {
  const primero = Object.keys(campos).find((k) => campos[k]);
  if (!primero || typeof document === 'undefined') return;
  setTimeout(() => (document.getElementById(ids[primero] ?? primero) as HTMLElement | null)?.focus());
}
