import { ParamMap } from '@angular/router';
import { DIAS_SEMANA, DiaSemana, diaDe, leerHorario } from './horario';
import { Job, esMensual } from '../models';

/**
 * La semana que arma el visitante en la portada (días y oficio) viaja por la
 * URL a las listas de personas y de ofertas:
 *
 *   /empleados?oficio=Limpieza&dias=Lun,Mie,Vie
 *
 * Sin horas (MID#72): filtrar por horas ocultaba a quien sí trabaja esos días.
 */
export interface Semana {
  dias: DiaSemana[];
}

/** Horas por día para estimar el pago de una oferta que no trae horario. */
export const HORAS_DEFECTO = 6;

/** Horas entre "08:00" y "12:00"; null si falta alguna. */
export function horasDe(inicio: string | null, fin: string | null): number | null {
  if (!inicio || !fin) return null;
  const [hi, mi] = inicio.split(':').map(Number);
  const [hf, mf] = fin.split(':').map(Number);
  const h = (hf * 60 + mf - (hi * 60 + mi)) / 60;
  return h > 0 ? h : null;
}

/** Lee `dias` de la URL (`horas` se ignora); null si no hay días elegidos. */
export function leerSemana(q: ParamMap): Semana | null {
  const dias = (q.get('dias') ?? '')
    .split(',')
    .map((d) => diaDe(d.trim()))
    .filter((d): d is DiaSemana => !!d);
  if (!dias.length) return null;
  return { dias: DIAS_SEMANA.filter((d) => dias.includes(d)) };
}

/** Query params de una semana, listos para `router.navigate`; borra el `horas` de enlaces viejos. */
export function semanaEnUrl(s: Semana | null): { dias: string | null; horas: null } {
  return { dias: s && s.dias.length ? s.dias.join(',') : null, horas: null };
}

/** Lo que paga una oferta en los días que coinciden con la semana elegida. */
export function pagoSemana(j: Pick<Job, 'horario' | 'precioHora' | 'modalidad'>, s: Semana & { horas?: number }): { comunes: DiaSemana[]; total: number } {
  const h = leerHorario(j.horario);
  const comunes = h.dias.filter((d) => s.dias.includes(d));
  // Salario mensual: su equivalente semanal (12 meses / 52 semanas), en proporcion a los dias que coinciden.
  if (esMensual(j.modalidad)) {
    return { comunes, total: h.dias.length ? Math.round((j.precioHora * 12 / 52) * comunes.length / h.dias.length) : 0 };
  }
  const precioHora = j.precioHora;
  const horasDia = horasDe(h.inicio, h.fin) ?? s.horas ?? HORAS_DEFECTO;
  return { comunes, total: Math.round(precioHora * horasDia * comunes.length) };
}

/** ¿Alguna de las etiquetas corresponde al oficio? Sin oficio, todo vale. */
export function coincideOficio(etiquetas: string[], oficio: string | null | undefined): boolean {
  if (!oficio || oficio === 'Todos') return true;
  const k = sinTildes(oficio);
  return etiquetas.some((t) => sinTildes(t).includes(k) || k.includes(sinTildes(t)));
}

export const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

/** Oficios distintos que aparecen en una lista de etiquetas, sin repetir por tildes. */
export function oficiosDe(listas: string[][], max = 6): string[] {
  const vistos = new Map<string, string>();
  for (const l of listas) for (const t of l) {
    const k = sinTildes(t);
    if (k && !vistos.has(k)) vistos.set(k, t.trim());
  }
  return Array.from(vistos.values()).slice(0, max);
}
