import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { HomeLoggedPage } from './inicio-privado';
import { configurar, sesionComo } from '../../../../testing/utilidades';

/** MID#79: «Ofertas para ti» usa las recomendadas, con motivos, y nunca rellena. */
describe('inicio: ofertas recomendadas', () => {
  afterEach(() => localStorage.clear());

  function abrir(recomendadas: object[]) {
    sesionComo('empleado');
    const http: HttpTestingController = configurar([HomeLoggedPage]);
    const f = TestBed.createComponent(HomeLoggedPage);
    f.detectChanges();
    http.expectOne((r) => r.url.endsWith('/ofertas/recomendadas')).flush(recomendadas);
    http.expectNone((r) => r.url.endsWith('/ofertas/destacadas'));
    http.match(() => true).forEach((r) => r.flush([]));
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('muestra cada oferta con su motivo', () => {
    const el = abrir([{ id: '7', titulo: 'Aseo', direccion: 'Calle 1', ciudad: 'Yopal', precioHora: 15000, modalidad: 'por_horas', horario: '', etiquetas: [], motivos: ['Limpieza', 'Yopal'] }]);
    expect(el.querySelector('.motivo_inicio_privado')?.textContent).toContain('Limpieza · Yopal');
  });

  it('sin coincidencias muestra el estado vacío', () => {
    const el = abrir([]);
    expect(el.querySelector('.vacio_inicio_privado')?.textContent).toContain('Completa tus especialidades');
  });
});
