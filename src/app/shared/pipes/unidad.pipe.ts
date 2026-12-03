import { Pipe, PipeTransform } from '@angular/core';
import { WorkModality, esMensual } from '../../core/models';

/**
 * Unidad del pago de una oferta segun su modalidad: "mes" o "hora".
 * Uso: por {{ job.modalidad | unidad }}
 */
@Pipe({ name: 'unidad', standalone: true })
export class UnidadPipe implements PipeTransform {
  transform(m: WorkModality | null | undefined): 'mes' | 'hora' {
    return esMensual(m) ? 'mes' : 'hora';
  }
}
