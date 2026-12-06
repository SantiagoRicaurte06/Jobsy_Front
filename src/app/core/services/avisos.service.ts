import { Injectable, signal } from '@angular/core';

export type TipoAviso = 'exito' | 'error' | 'info';

export interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
}

/** Cuánto dura cada tipo; un error se lee con más calma. */
const DURACION: Record<TipoAviso, number> = { exito: 4000, info: 5000, error: 8000 };
const MAX_VISIBLES = 3;
/** Un mismo texto repetido en este lapso no se apila otra vez. */
const VENTANA_DUPLICADO = 1500;

/**
 * Cola única de avisos temporales (Front#127). Cada aviso expira por su cuenta;
 * se ven a lo sumo 3 y el más viejo cede su sitio. Distinto de las
 * notificaciones persistentes de la campana.
 */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  private readonly _avisos = signal<Aviso[]>([]);
  readonly avisos = this._avisos.asReadonly();
  private siguiente = 1;
  private recientes = new Map<string, number>();
  private temporizadores = new Map<number, ReturnType<typeof setTimeout>>();

  exito(texto: string): void {
    this.mostrar(texto, 'exito');
  }

  error(texto: string): void {
    this.mostrar(texto, 'error');
  }

  info(texto: string): void {
    this.mostrar(texto, 'info');
  }

  mostrar(texto: string, tipo: TipoAviso = 'info'): void {
    const ahora = Date.now();
    const clave = tipo + texto;
    if (ahora - (this.recientes.get(clave) ?? -Infinity) < VENTANA_DUPLICADO) return;
    this.recientes.set(clave, ahora);

    const aviso: Aviso = { id: this.siguiente++, texto, tipo };
    const lista = [...this._avisos(), aviso];
    for (const viejo of lista.splice(0, Math.max(0, lista.length - MAX_VISIBLES))) this.limpiarTemporizador(viejo.id);
    this._avisos.set(lista);
    this.temporizadores.set(aviso.id, setTimeout(() => this.cerrar(aviso.id), DURACION[tipo]));
  }

  cerrar(id: number): void {
    this.limpiarTemporizador(id);
    this._avisos.update((l) => l.filter((a) => a.id !== id));
  }

  private limpiarTemporizador(id: number): void {
    clearTimeout(this.temporizadores.get(id));
    this.temporizadores.delete(id);
  }
}
