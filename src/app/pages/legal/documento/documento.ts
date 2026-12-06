import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { LegalService } from '../../../core/services';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ClaveDocumento, DOCUMENTOS } from '../textos';

/** Clave de la página → documento en el registro de versiones del MID. */
const EN_REGISTRO: Record<ClaveDocumento, string> = {
  sitio: 'terminos_sitio',
  terminos: 'terminos_usuarios',
  compra: 'condiciones_compra',
  privacidad: 'tratamiento_datos',
  cookies: 'politica_cookies',
};

/** Muestra un documento legal de textos.ts; la ruta dice cuál (data.doc). */
@Component({
  selector: 'jobsy-documento-legal',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './documento.html',
  styleUrl: './documento.scss',
})
export class LegalDocumentPage {
  readonly doc = input.required<ClaveDocumento>();
  readonly documento = computed(() => DOCUMENTOS[this.doc()]);
  private versiones = toSignal(inject(LegalService).versiones().pipe(catchError(() => of([]))), { initialValue: [] });
  /** Versión y fecha propias de este documento, del MID (Front#128). */
  readonly vigente = computed(() => this.versiones().find((v) => v.documento === EN_REGISTRO[this.doc()]));
}
