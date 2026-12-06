import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { Observable, Subject, filter, merge } from 'rxjs';
import type { Vivo } from '../utils/refresco';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

/** Lo que manda el MID: qué revalidar, nunca datos (MID#85). */
export interface AvisoVivo {
  id: number;
  tipo: string;
  recurso: string;
  recursoId?: string;
}

const ESPERA_MIN = 1_000;
const ESPERA_MAX = 30_000;

/**
 * Flujo SSE de `GET /api/eventos`. Se lee con fetch para mandar el token en la
 * cabecera (EventSource no deja) y así no queda en la URL ni en los registros.
 * Se reconecta con espera exponencial, se pausa con la pestaña oculta y
 * reanuda con Last-Event-ID. Mientras `conectado()` sea false, las vistas
 * siguen con su sondeo de siempre.
 */
@Injectable({ providedIn: 'root' })
export class EventosService {
  private auth = inject(AuthService);
  private avisos = new Subject<AvisoVivo>();
  private control?: AbortController;
  private temporizador?: ReturnType<typeof setTimeout>;
  private espera = ESPERA_MIN;
  private ultimoId = 0;

  readonly conectado = signal(false);

  constructor() {
    const alCambiarVisibilidad = () => this.revisar();
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    effect(() => {
      this.auth.isLoggedIn();
      this.revisar();
    });
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      this.detener();
    });
  }

  /** Avisos de un recurso; «reiniciar» (se perdieron avisos) llega a todos. */
  de(recurso: string): Observable<AvisoVivo> {
    return this.avisos.pipe(filter((a) => a.recurso === recurso || a.tipo === 'reiniciar'));
  }

  /** Para refrescarMientrasVisible: avisos de estos recursos y estado de la conexión. */
  vivo(...recursos: string[]): Vivo {
    return { avisos: merge(...recursos.map((r) => this.de(r))), conectado: () => this.conectado() };
  }

  /** Conecta si hay sesión y la pestaña se ve; si no, corta. */
  private revisar(): void {
    const debe = !environment.useMocks && this.auth.isLoggedIn() && document.visibilityState === 'visible';
    if (!debe) this.detener();
    else if (!this.control && !this.temporizador) void this.conectar();
  }

  private detener(): void {
    clearTimeout(this.temporizador);
    this.temporizador = undefined;
    this.control?.abort();
    this.control = undefined;
    this.conectado.set(false);
  }

  private reintentar(): void {
    this.control = undefined;
    this.conectado.set(false);
    const espera = this.espera;
    this.espera = Math.min(this.espera * 2, ESPERA_MAX);
    this.temporizador = setTimeout(() => {
      this.temporizador = undefined;
      this.revisar();
    }, espera + Math.random() * 500);
  }

  private async conectar(): Promise<void> {
    const control = new AbortController();
    this.control = control;
    const cabeceras: Record<string, string> = { Accept: 'text/event-stream' };
    if (this.auth.token) cabeceras['Authorization'] = `Bearer ${this.auth.token}`;
    if (this.ultimoId) cabeceras['Last-Event-ID'] = String(this.ultimoId);
    try {
      const res = await fetch(`${environment.apiUrl}/eventos`, { headers: cabeceras, signal: control.signal });
      // Sin sesión válida no se insiste: el sondeo sigue y el login reabre.
      if (res.status === 401 || res.status === 403) {
        this.control = undefined;
        this.conectado.set(false);
        return;
      }
      if (!res.ok || !res.body) throw new Error(`eventos ${res.status}`);
      await this.leer(res.body);
    } catch {
      // red caída o abortado: abajo se decide
    }
    if (this.control === control) this.reintentar();
  }

  private async leer(cuerpo: ReadableStream<Uint8Array>): Promise<void> {
    const lector = cuerpo.getReader();
    const texto = new TextDecoder();
    let resto = '';
    for (;;) {
      const { value, done } = await lector.read();
      if (done) return;
      resto += texto.decode(value, { stream: true });
      let fin: number;
      while ((fin = resto.indexOf('\n\n')) >= 0) {
        this.bloque(resto.slice(0, fin));
        resto = resto.slice(fin + 2);
      }
    }
  }

  private bloque(b: string): void {
    if (b.startsWith(': conectado')) {
      this.conectado.set(true);
      this.espera = ESPERA_MIN;
      return;
    }
    const dato = b.split('\n').find((l) => l.startsWith('data: '));
    if (!dato) return; // latido u otro comentario
    let a: AvisoVivo;
    try {
      a = JSON.parse(dato.slice(6));
    } catch {
      return;
    }
    if (a.tipo === 'reiniciar') {
      // El MID se reinició o el búfer ya no tenía lo nuestro: se numera de nuevo.
      this.ultimoId = 0;
    } else if (a.id <= this.ultimoId) {
      return; // repetido tras reanudar
    } else {
      this.ultimoId = a.id;
    }
    this.avisos.next(a);
  }
}
