import { TestBed } from '@angular/core/testing';
import { EventosService, AvisoVivo } from './eventos.service';
import { configurar, sesionComo } from '../../../testing/utilidades';

/** MID#85: flujo SSE con reanudación, sin duplicados y en pausa con la pestaña oculta. */
describe('EventosService', () => {
  let flujos: ReadableStreamDefaultController<Uint8Array>[];
  let pedidas: RequestInit[];
  const cod = new TextEncoder();
  const empujar = (i: number, t: string) => flujos[i].enqueue(cod.encode(t));
  const esperar = () => new Promise((r) => setTimeout(r, 0));
  let visible: DocumentVisibilityState;

  beforeEach(() => {
    flujos = [];
    pedidas = [];
    visible = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visible });
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => {
      pedidas.push(init);
      const body = new ReadableStream<Uint8Array>({ start: (c) => { flujos.push(c); } });
      return Promise.resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
    }));
    sesionComo('empleado');
    configurar();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('entrega los avisos del recurso, descarta repetidos y reanuda con Last-Event-ID', async () => {
    const s = TestBed.inject(EventosService);
    const recibidos: AvisoVivo[] = [];
    s.de('notificaciones').subscribe((a) => recibidos.push(a));
    TestBed.tick();
    await esperar();
    expect((pedidas[0].headers as Record<string, string>)['Authorization']).toBe('Bearer mock');

    empujar(0, ': conectado\n\nid: 4\ndata: {"id":4,"tipo":"notificacion","recurso":"notificaciones"}\n\n');
    empujar(0, 'id: 5\ndata: {"id":5,"tipo":"pedido","recurso":"pedidos"}\n\n: latido\n\n');
    await esperar();
    expect(s.conectado()).toBe(true);
    expect(recibidos.map((a) => a.id)).toEqual([4]);

    // Se corta la red: reconecta pidiendo lo posterior al 5.
    vi.useFakeTimers();
    flujos[0].close();
    await vi.advanceTimersByTimeAsync(0);
    expect(s.conectado()).toBe(false);
    await vi.advanceTimersByTimeAsync(2_000);
    expect((pedidas[1].headers as Record<string, string>)['Last-Event-ID']).toBe('5');

    // Un repetido tras reanudar no se entrega dos veces.
    empujar(1, ': conectado\n\nid: 4\ndata: {"id":4,"tipo":"notificacion","recurso":"notificaciones"}\n\n');
    empujar(1, 'id: 6\ndata: {"id":6,"tipo":"notificacion","recurso":"notificaciones"}\n\n');
    await vi.advanceTimersByTimeAsync(0);
    expect(recibidos.map((a) => a.id)).toEqual([4, 6]);
  });

  it('con la pestaña oculta corta la conexión y la reabre al volver', async () => {
    const s = TestBed.inject(EventosService);
    TestBed.tick();
    await esperar();
    empujar(0, ': conectado\n\n');
    await esperar();
    expect(s.conectado()).toBe(true);

    visible = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    expect(s.conectado()).toBe(false);
    expect(pedidas[0].signal?.aborted).toBe(true);

    visible = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await esperar();
    expect(pedidas.length).toBe(2);
  });
});
