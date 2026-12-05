import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { DetalleEmpleadorPage } from './detalle-empleador';
import { EmpleadorChipComponent } from '../../../shared/components/empleador-chip/empleador-chip';
import { configurar } from '../../../../testing/utilidades';

/** MID#83: perfil público del empleador y enlace desde la oferta. */
describe('perfil público del empleador', () => {
  function abrir(perfil: object | null, resenas: object[] = []) {
    const http: HttpTestingController = configurar([DetalleEmpleadorPage]);
    const f = TestBed.createComponent(DetalleEmpleadorPage);
    f.componentRef.setInput('id', '9');
    f.detectChanges();
    const p = http.expectOne((r) => r.url.endsWith('/empleadores/9'));
    const r = http.expectOne((r) => r.url.endsWith('/empleadores/9/resenas'));
    if (perfil) { p.flush(perfil); r.flush(resenas); } else { p.flush({}, { status: 404, statusText: 'x' }); }
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('muestra cifras y reseñas', () => {
    const el = abrir({ id: '9', nombre: 'Marta G.', miembroDesde: '2026-01-02', ofertasActivas: 2, contratacionesCompletadas: 1, calificacion: 4.5, totalResenas: 1 },
      [{ autor: 'Ana R.', estrellas: 5, texto: 'Muy amable', fecha: '2026-11-01' }]);
    expect(el.textContent).toContain('Marta G.');
    expect(el.querySelectorAll('.cifras_empleador dd')[0].textContent).toBe('2');
    expect(el.textContent).toContain('Muy amable');
  });

  it('sin reseñas lo dice y un perfil privado no se muestra', () => {
    const el = abrir({ id: '9', nombre: 'Marta G.', miembroDesde: '2026-01-02', ofertasActivas: 0, contratacionesCompletadas: 0, calificacion: 0, totalResenas: 0 });
    expect(el.textContent).toContain('Sin reseñas todavía');
    expect(abrir(null).textContent).toContain('no es público');
  });

  it('la oferta enlaza al empleador solo si su perfil es público', () => {
    configurar([EmpleadorChipComponent]);
    const f = TestBed.createComponent(EmpleadorChipComponent);
    f.componentRef.setInput('empleador', { id: '9', nombre: 'Marta G.', perfilPublico: true });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('a')?.getAttribute('href')).toBe('/empleadores/9');
    f.componentRef.setInput('empleador', { id: '9', nombre: 'Marta G.', perfilPublico: false });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('a')).toBeNull();
  });
});
