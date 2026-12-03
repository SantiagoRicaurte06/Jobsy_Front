import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService, Hiring } from '../../core/services';
import { User } from '../../core/models';
import { HiringsPage } from './contrataciones';

/** Pestaña vacía de Mis trabajos / Contrataciones: un mensaje propio por filtro y rol. */
describe('Contrataciones: estado vacío por filtro', () => {
  const casos = [
    { rol: 'empleado', filtro: 'completada', titulo: 'Aún no tienes trabajos finalizados' },
    { rol: 'empleado', filtro: 'activa', titulo: 'No tienes trabajos en curso' },
    { rol: 'empleador', filtro: 'completada', titulo: 'Aún no tienes contrataciones finalizadas' },
    { rol: 'empleador', filtro: 'todas', titulo: 'Aún no has contratado a nadie' },
  ] as const;

  for (const c of casos) {
    it(`${c.rol} · ${c.filtro} → «${c.titulo}»`, async () => {
      TestBed.configureTestingModule({
        imports: [HiringsPage],
        providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
      });
      TestBed.inject(AuthService).actualizarUsuario({ rol: c.rol } as User);
      const fixture = TestBed.createComponent(HiringsPage);
      const page = fixture.componentInstance;
      fixture.detectChanges(); // ngOnInit lanza la carga; la respuesta no llega en la prueba.
      // Una contratación en curso y ninguna finalizada (criterio de la issue #100).
      page.lista.set(c.filtro === 'todas' ? [] : [{ id: '1', estado: c.filtro === 'activa' ? 'completada' : 'activa' } as Hiring]);
      page.cargando.set(false);
      page.filtro.set(c.filtro);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).toContain(c.titulo);
    });
  }
});

/** Front#92: el filtro activo se anuncia a lectores de pantalla. */
describe('HiringsPage: filtros accesibles', () => {
  it('marca con aria-pressed solo el filtro activo', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [HiringsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const f = TestBed.createComponent(HiringsPage);
    f.detectChanges();
    const botones = () => [...(f.nativeElement as HTMLElement).querySelectorAll('.filtros_contrataciones button')];
    expect(botones().map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    (botones()[2] as HTMLButtonElement).click();
    f.detectChanges();
    expect(botones().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
  });
});
