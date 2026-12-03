import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { UserDocument } from '../models';

/** Documento en la cola de revision, con su titular (MID#37). */
export interface DocumentoRevision extends UserDocument {
  usuarioId: string;
  nombre?: string;
  email?: string;
}

export type DecisionDocumento = 'verificado' | 'rechazado';

/**
 * Revision de documentos de verificacion (Front#78) y apertura de archivos
 * privados. Los documentos solo se sirven con sesion (MID#36): un enlace
 * normal no manda el token, asi que se descargan como blob y se abren desde
 * memoria.
 */
@Injectable({ providedIn: 'root' })
export class DocumentosService {
  private api = inject(ApiService);
  private http = inject(HttpClient);

  /** Cola por estado, la mas antigua primero. Solo admin. */
  cola(estado: 'pendiente' | DecisionDocumento = 'pendiente'): Observable<DocumentoRevision[]> {
    return this.api.get<DocumentoRevision[]>('/admin/documentos', { estado });
  }

  /** Aprueba o rechaza un documento pendiente; rechazar exige motivo (5-500). */
  revisar(id: string, estado: DecisionDocumento, motivo = ''): Observable<UserDocument> {
    return this.api.put<UserDocument>(`/admin/documentos/${id}`, { estado, motivo });
  }

  /** Descarga el archivo con la sesion (el interceptor pone el token). */
  archivo(url: string): Observable<Blob> {
    return this.http.get(url, { responseType: 'blob' });
  }

  /** Abre el archivo privado en otra pestana. */
  abrir(url: string): void {
    // La pestana se abre en el clic: si se abre al llegar el blob, el navegador la bloquea.
    const ventana = window.open('', '_blank');
    this.archivo(url).subscribe({
      next: (b) => {
        const local = URL.createObjectURL(b);
        if (ventana) ventana.location.href = local;
        setTimeout(() => URL.revokeObjectURL(local), 60_000);
      },
      error: () => ventana?.close(),
    });
  }
}
