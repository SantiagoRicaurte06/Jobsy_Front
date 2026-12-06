import { Pipe, PipeTransform } from '@angular/core';
import { formatDate, registerLocaleData } from '@angular/common';
import localeEsCO from '@angular/common/locales/es-CO';
import { horaLegible, leerHorario } from '../../core/utils/horario';

/**
 * Formateadores únicos de hora (Front#125): toda hora visible en 12 h con
 * «a. m.»/«p. m.» y en hora de Colombia. La API y el almacenamiento siguen en
 * HH:mm y UTC.
 */
const ZONA_COLOMBIA = '-0500';
// Idempotente: así el formato no depende de que la app ya lo haya registrado.
registerLocaleData(localeEsCO);
const HHMM = /^\d{1,2}:\d{2}/;

/** "08:00" → "8 a. m.". Lo que no es una hora se deja tal cual. */
@Pipe({ name: 'hora', standalone: true })
export class HoraPipe implements PipeTransform {
  transform(hhmm: string | null | undefined): string {
    return hhmm && HHMM.test(hhmm) ? horaLegible(hhmm.slice(0, 5)) : (hhmm ?? '');
  }
}

/** Texto de horario del MID ("Lun, Mar · 06:00 a 18:00") → "Lun, Mar · 6 a. m. – 6 p. m.". */
@Pipe({ name: 'horario', standalone: true })
export class HorarioPipe implements PipeTransform {
  transform(texto: string | null | undefined): string {
    const h = leerHorario(texto);
    if (!h.inicio || !h.fin) return texto ?? '';
    const horas = `${horaLegible(h.inicio)} – ${horaLegible(h.fin)}`;
    return h.dias.length ? `${h.dias.join(', ')} · ${horas}` : horas;
  }
}

/** Fecha y hora: "4 dic 2026, 3:05 p. m." en hora de Colombia. */
@Pipe({ name: 'fechaHora', standalone: true })
export class FechaHoraPipe implements PipeTransform {
  transform(valor: string | number | Date | null | undefined, conAnio = true): string {
    if (valor == null || valor === '') return '';
    return formatDate(valor, conAnio ? 'd MMM y, h:mm a' : 'd MMM, h:mm a', 'es-CO', ZONA_COLOMBIA);
  }
}

/** Solo la hora de un instante, en 12 h y hora de Colombia. */
export function horaDeInstante(valor: string | Date): string {
  const d = new Date(valor);
  return isNaN(d.getTime()) ? '' : formatDate(d, 'h:mm a', 'es-CO', ZONA_COLOMBIA);
}
