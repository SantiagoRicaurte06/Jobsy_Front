import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { environment } from '../../../environments/environment';
import { Paginated } from '../models';
import { mockResponse } from '../../mocks';
import { AceptacionLegal, VERSIONES } from '../../pages/legal/textos';

/** Una fila de la bitacora de auditoria (soporte.auditoria). */
export interface EventoAuditoria {
  id: string;
  fecha: string; // UTC
  usuarioId?: string;
  accion: string;
  metodo: string;
  ruta: string;
  estado: number;
  ip: string;
  agenteUsuario: string;
  dispositivo: string;
  peticionId: string;
  detalle: string;
  /** Presentación (MID#90). */
  usuarioNombre?: string;
  usuarioCorreo?: string;
  rol?: string;
  descripcion?: string;
}

/** Versión vigente de un documento legal; el MID es la fuente (Front#128). */
export interface VersionLegal {
  documento: string;
  version: string;
  /** AAAA-MM-DD; vacía mientras el responsable legal no apruebe la fecha (Front#115). */
  vigenteDesde: string;
  aceptable: boolean;
  historial: { version: string; vigenteDesde: string; cambios: string }[];
}

export interface FiltroAuditoria {
  email?: string;
  usuario?: string;
  accion?: string;
  ip?: string;
  metodo?: string;
  resultado?: string; // 2xx, 4xx, 5xx
  desde?: string; // RFC3339
  hasta?: string;
  page?: number;
  pageSize?: number;
}

/** Aceptacion de documentos legales y consulta de la bitacora (admin). */
@Injectable({ providedIn: 'root' })
export class LegalService {
  private api = inject(ApiService);

  /**
   * Deja constancia en el servidor (fecha, IP, navegador, dispositivo) de que
   * el usuario con sesion acepto estos documentos. Si falla, no se debe seguir.
   */
  aceptar(aceptaciones: AceptacionLegal[]): Observable<void> {
    if (environment.useMocks) return mockResponse(undefined as void);
    return this.api.post<void>('/legal/aceptaciones', { aceptaciones });
  }

  /** Versión, vigencia e historial de cada documento (Front#128). */
  versiones(): Observable<VersionLegal[]> {
    if (environment.useMocks) {
      return mockResponse(Object.entries(VERSIONES).map(([documento, version]) => ({ documento, version, vigenteDesde: '', aceptable: true, historial: [] })));
    }
    return this.api.get<VersionLegal[]>('/legal/versiones');
  }

  /** Ultima version aceptada de cada documento: {documento: version} (Front#79). */
  misAceptaciones(): Observable<Partial<Record<string, string>>> {
    if (environment.useMocks) return mockResponse({ ...VERSIONES });
    return this.api.get<Partial<Record<string, string>>>('/legal/aceptaciones');
  }

  /** Bitacora filtrada, de lo mas reciente a lo mas antiguo. Solo admin. */
  auditoria(f: FiltroAuditoria): Observable<Paginated<EventoAuditoria>> {
    if (environment.useMocks) {
      return mockResponse<Paginated<EventoAuditoria>>({
        items: [], page: 1, pageSize: f.pageSize ?? 50, total: 0, totalPages: 0, hasMore: false,
      });
    }
    const params: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '') params[k] = v;
    return this.api.get<Paginated<EventoAuditoria>>('/admin/auditoria', params);
  }
}
