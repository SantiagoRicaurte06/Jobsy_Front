import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { HiringsPage } from './contrataciones';
import { Hiring } from '../../core/services';
import { configurar, errorMid, sesionComo } from '../../../testing/utilidades';

/** Front#105: finalizar y reseñar, con caso feliz, validación y error de servidor. */
describe('contrataciones (comportamiento)', () => {
  let http: HttpTestingController;
  let c: HiringsPage;
  const h = { id: '7', titulo: 'Aseo', contraparte: 'Ana', contraparteId: '9', estado: 'activa', soyEmpleador: true } as unknown as Hiring;

  beforeEach(() => {
    localStorage.clear();
    sesionComo('empleador');
    http = configurar([HiringsPage]);
    c = TestBed.createComponent(HiringsPage).componentInstance;
    c.lista.set([h]);
  });
  afterEach(() => localStorage.clear());

  it('finalizar pide confirmación y deja abrir la reseña', () => {
    c.finalizar(h);
    expect(c.pendiente()).not.toBeNull();
    c.pendiente()!.accion();
    http.expectOne((r) => r.url.endsWith('/7/finalizar')).flush({ id: '7', estado: 'completada' });
    expect(c.lista()[0].estado).toBe('completada');
    expect(c.resena()?.id).toBe('7');
  });

  it('finalizar con error del servidor lo explica', () => {
    c.finalizar(h, true);
    http.expectOne((r) => r.url.endsWith('/7/finalizar')).flush(errorMid('Solo quien contrató puede finalizar.'), { status: 403, statusText: 'x' });
    expect(c.aviso()).toBe('Solo quien contrató puede finalizar.');
    expect(c.ocupado()).toBeNull();
  });

  it('reseña: exige comentario, publica y marca la contratación', () => {
    c.abrirResena(h);
    c.publicarResena(h);
    expect(c.aviso()).toContain('comentario');
    c.resena.set({ id: '7', calificacion: 4, comentario: 'Muy puntual' });
    c.publicarResena(h);
    const req = http.expectOne((r) => r.method === 'POST' && r.url.includes('resenas'));
    expect(req.request.body).toMatchObject({ sobreUsuarioId: '9', calificacion: 4, comentario: 'Muy puntual' });
    req.flush({});
    expect(c.lista()[0].yaResenada).toBe(true);
  });

  it('reseña duplicada: muestra el error del servidor', () => {
    c.resena.set({ id: '7', calificacion: 5, comentario: 'Otra vez' });
    c.publicarResena(h);
    http.expectOne((r) => r.url.includes('resenas')).flush(errorMid('Ya reseñaste esta contratación.'), { status: 409, statusText: 'x' });
    expect(c.aviso()).toBe('Ya reseñaste esta contratación.');
  });
});
