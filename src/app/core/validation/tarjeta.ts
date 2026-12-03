/**
 * Reglas de tarjeta compartidas por el checkout y la recarga (Jobsy_Front#90).
 * Del numero solo salen del navegador el titular y los ultimos 4 digitos.
 */
import { hoyISO, mesActual, nombrePersona } from './reglas';

export type Franquicia = 'visa' | 'mastercard' | 'amex' | null;

export const NOMBRE_FRANQUICIA: Record<Exclude<Franquicia, null>, string> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express',
};

export const soloDigitos = (s: string) => s.replace(/\D/g, '');

export function franquicia(numero: string): Franquicia {
  const n = soloDigitos(numero);
  if (/^3[47]/.test(n)) return 'amex';
  if (/^4/.test(n)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard';
  return null;
}

/** Longitudes validas y del CVV por franquicia. */
const LARGOS: Record<Exclude<Franquicia, null>, number[]> = { visa: [13, 16, 19], mastercard: [16], amex: [15] };
export const largoMaximo = (f: Franquicia) => (f ? Math.max(...LARGOS[f]) : 19);
export const largoCvv = (f: Franquicia) => (f === 'amex' ? 4 : 3);

/** Agrupa como en el plastico: Amex 4-6-5, el resto de a 4. */
export function formatearNumero(numero: string): string {
  const f = franquicia(numero);
  const n = soloDigitos(numero).slice(0, largoMaximo(f));
  if (f === 'amex') return [n.slice(0, 4), n.slice(4, 10), n.slice(10, 15)].filter(Boolean).join(' ');
  return (n.match(/.{1,4}/g) ?? []).join(' ');
}

/** "1228" o "12/28" -> "12/28" mientras se escribe. */
export function formatearVencimiento(valor: string): string {
  const n = soloDigitos(valor).slice(0, 4);
  return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
}

/** Digito de control (Luhn): descarta numeros mal tecleados. */
export function luhn(n: string): boolean {
  let suma = 0;
  for (let i = 0; i < n.length; i++) {
    let d = +n[n.length - 1 - i];
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    suma += d;
  }
  return n.length > 0 && suma % 10 === 0;
}

export interface DatosTarjeta { numero: string; titular: string; vencimiento: string; cvv: string }

/** Errores por campo: { numero, titular, vencimiento, cvv }. Vacio = valida. */
export function validarTarjeta(t: DatosTarjeta): Record<string, string> {
  const e: Record<string, string> = {};
  const n = soloDigitos(t.numero);
  const f = franquicia(n);
  if (!n) e['numero'] = 'Escribe el número de la tarjeta.';
  else if (!f) e['numero'] = 'Aceptamos Visa, Mastercard y American Express.';
  else if (!LARGOS[f].includes(n.length) || !luhn(n)) e['numero'] = `El número de ${NOMBRE_FRANQUICIA[f]} no es válido.`;
  const titular = nombrePersona('El nombre del titular', t.titular);
  if (titular) e['titular'] = titular;
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(t.vencimiento.trim());
  if (!m) e['vencimiento'] = 'Escribe el vencimiento como MM/AA.';
  else {
    const vence = `20${m[2]}-${m[1]}`;
    if (vence < mesActual()) e['vencimiento'] = 'La tarjeta está vencida.';
    else if (vence > hoyISO(0, 20).slice(0, 7)) e['vencimiento'] = 'Revisa el año de vencimiento.';
  }
  const cvv = t.cvv.trim();
  if (!/^\d+$/.test(cvv) || cvv.length !== largoCvv(f)) e['cvv'] = `El CVV tiene ${largoCvv(f)} dígitos.`;
  return e;
}
