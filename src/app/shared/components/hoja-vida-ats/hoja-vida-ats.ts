import { Component, input } from '@angular/core';

/** "2022-01" -> "01/2022" (formato que leen bien los ATS). */
export const mesAts = (m?: string) => (m && /^\d{4}-\d{2}/.test(m) ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : '');

/**
 * Hoja de vida para imprimir o guardar como PDF (Jobsy_Front#98): una sola
 * columna, texto real (seleccionable), encabezados convencionales, fechas
 * MM/AAAA y sin tablas, imagenes ni iconos, para que la lean los sistemas ATS.
 * No incluye el numero de documento.
 */
@Component({
  selector: 'jobsy-hoja-vida-ats',
  standalone: true,
  template: `
    <article class="hv_ats">
      <h1>{{ nombre() }}</h1>
      <p>{{ contacto() }}</p>

      @if (resumen()) {
        <h2>Perfil</h2>
        <p>{{ resumen() }}</p>
      }
      @if (experiencias().length) {
        <h2>Experiencia</h2>
        @for (e of experiencias(); track $index) {
          <h3>{{ e.cargo }} — {{ e.empresa }}</h3>
          <p>{{ mes(e.desde) }} - {{ e.hasta ? mes(e.hasta) : 'Actual' }}</p>
          @if (e.descripcion) { <p>{{ e.descripcion }}</p> }
        }
      }
      @if (educacion().length) {
        <h2>Educación</h2>
        @for (e of educacion(); track $index) {
          <h3>{{ e.titulo }} — {{ e.institucion }}</h3>
          <p>{{ e.ano }}</p>
        }
      }
      @if (habilidades().length) {
        <h2>Habilidades</h2>
        <p>{{ habilidades().join(', ') }}</p>
      }
      @if (certificaciones().length) {
        <h2>Certificaciones</h2>
        @for (c of certificaciones(); track c) { <p>{{ c }}</p> }
      }
    </article>
  `,
  styles: [`
    .hv_ats { font-family: Arial, Helvetica, sans-serif; color: #000; font-size: 11pt; line-height: 1.35; }
    .hv_ats h1 { font-size: 18pt; margin: 0 0 4pt; }
    .hv_ats h2 { font-size: 13pt; margin: 14pt 0 4pt; border-bottom: 1px solid #000; }
    .hv_ats h3 { font-size: 11pt; margin: 8pt 0 0; }
    .hv_ats p { margin: 2pt 0; }
  `],
})
export class HojaVidaAtsComponent {
  readonly nombre = input('');
  /** Correo, telefono y ciudad en una linea. */
  readonly contacto = input('');
  readonly resumen = input('');
  readonly experiencias = input<{ cargo: string; empresa: string; desde: string; hasta?: string; descripcion: string }[]>([]);
  readonly educacion = input<{ titulo: string; institucion: string; ano: string }[]>([]);
  readonly habilidades = input<string[]>([]);
  readonly certificaciones = input<string[]>([]);
  readonly mes = mesAts;
}
