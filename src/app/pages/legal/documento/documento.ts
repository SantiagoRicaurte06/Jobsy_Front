import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClaveDocumento, DOCUMENTOS, EMPRESA } from '../textos';

/** Muestra un documento legal de textos.ts; la ruta dice cuál (data.doc). */
@Component({
  selector: 'jobsy-documento-legal',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './documento.html',
  styleUrl: './documento.scss',
})
export class LegalDocumentPage {
  readonly doc = input.required<ClaveDocumento>();
  readonly documento = computed(() => DOCUMENTOS[this.doc()]);
  readonly fecha = EMPRESA.fecha;
}
