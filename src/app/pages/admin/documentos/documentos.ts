import { Component, inject, signal, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { DecisionDocumento, DocumentoRevision, DocumentosService } from '../../../core/services';
import { mensajeDe } from '../../../core/utils/errores';

const NOMBRES: Record<string, string> = {
  antecedentes: 'Certificado de antecedentes',
  foto: 'Foto del documento de identidad',
};

/**
 * Cola de documentos de verificacion (Front#78, MID#37). Solo se deciden los
 * pendientes; rechazar exige motivo, que el titular ve en su perfil.
 */
import { FechaHoraPipe } from '../../../shared/pipes/hora.pipe';

import { EventosService } from '../../../core/services/eventos.service';
import { refrescarMientrasVisible } from '../../../core/utils/refresco';
@Component({
  selector: 'jobsy-admin-documentos',
  standalone: true,
  imports: [FechaHoraPipe, FormsModule],
  templateUrl: './documentos.html',
  styleUrl: './documentos.scss',
})
export class AdminDocumentosPage {
  private docs = inject(DocumentosService);
  private eventos = inject(EventosService);
  private destroyRef = inject(DestroyRef);

  readonly estado = signal<'pendiente' | DecisionDocumento>('pendiente');
  readonly items = signal<DocumentoRevision[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  /** Documento con el formulario de rechazo abierto. */
  readonly rechazando = signal<string | null>(null);
  readonly motivo = signal('');
  readonly enviando = signal(false);

  constructor() {
    refrescarMientrasVisible(this.destroyRef, () => this.cargar(), 60_000, this.eventos.vivo('documentos'));
    this.cargar();
  }

  nombreTipo(t: string): string {
    return NOMBRES[t] ?? t;
  }

  filtrar(e: 'pendiente' | DecisionDocumento): void {
    this.estado.set(e);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.docs.cola(this.estado()).subscribe({
      next: (l) => { this.items.set(l); this.cargando.set(false); },
      error: (e: HttpErrorResponse) => {
        this.error.set(mensajeDe(e, 'No pudimos cargar los documentos.'));
        this.cargando.set(false);
      },
    });
  }

  ver(d: DocumentoRevision): void {
    this.docs.abrir(d.archivoUrl);
  }

  aprobar(d: DocumentoRevision): void {
    this.decidir(d, 'verificado', '');
  }

  confirmarRechazo(d: DocumentoRevision): void {
    const m = this.motivo().trim();
    if (m.length < 5) {
      this.error.set('Escribe el motivo del rechazo (mínimo 5 caracteres): el titular lo verá.');
      return;
    }
    this.decidir(d, 'rechazado', m);
  }

  private decidir(d: DocumentoRevision, estado: DecisionDocumento, motivo: string): void {
    this.enviando.set(true);
    this.error.set('');
    this.docs.revisar(d.id, estado, motivo).subscribe({
      next: () => {
        this.items.update((l) => l.filter((x) => x.id !== d.id));
        this.rechazando.set(null);
        this.motivo.set('');
        this.enviando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(mensajeDe(e, 'No pudimos guardar la decisión.'));
        this.enviando.set(false);
      },
    });
  }
}
