import { TestBed } from '@angular/core/testing';
import { CoincideComponent, coinciden } from './coincide';

// Front#121: la confirmación se evalúa en vivo y se reevalúa al cambiar cualquiera de las dos.
describe('CoincideComponent', () => {
  it('no opina con la confirmación vacía', () => {
    expect(coinciden('Clave123', '')).toBeNull();
  });

  it('avisa sin enviar y se corrige al igualar o al cambiar la contraseña', () => {
    const f = TestBed.createComponent(CoincideComponent);
    const texto = () => (f.nativeElement as HTMLElement).textContent!.trim();
    f.componentRef.setInput('password', 'Jobsy2026x');
    f.componentRef.setInput('confirm', 'Jobsy2026y');
    f.detectChanges();
    expect(texto()).toContain('no coinciden');
    f.componentRef.setInput('confirm', 'Jobsy2026x');
    f.detectChanges();
    expect(texto()).toContain('coinciden');
    expect(texto()).not.toContain('no coinciden');
    f.componentRef.setInput('password', 'Jobsy2026z');
    f.detectChanges();
    expect(texto()).toContain('no coinciden');
  });
});
