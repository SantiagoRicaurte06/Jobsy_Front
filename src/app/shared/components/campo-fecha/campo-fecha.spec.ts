import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { CampoFechaComponent } from './campo-fecha';

@Component({
  standalone: true,
  imports: [CampoFechaComponent, FormsModule],
  template: `<label for="f">Fecha</label>
    <jobsy-campo-fecha idCampo="f" tipo="time" [invalido]="malo()" describedby="e" [ngModel]="valor()" (ngModelChange)="valor.set($event)" [ngModelOptions]="{standalone: true}" />`,
})
class Anfitrion {
  readonly valor = signal('08:00');
  readonly malo = signal(false);
}

/** Front#92: campo compartido de fecha/hora con ngModel y accesibilidad. */
describe('CampoFechaComponent', () => {
  it('sincroniza ngModel en ambos sentidos y marca el error accesible', async () => {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const input = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
    expect(input.type).toBe('time');
    expect(input.id).toBe('f');
    expect(input.step).toBe('900');
    expect(input.value).toBe('08:00');
    input.value = '09:15';
    input.dispatchEvent(new Event('input'));
    expect(f.componentInstance.valor()).toBe('09:15');
    f.componentInstance.malo.set(true);
    f.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('e');
    expect(input.classList.contains('is-invalid')).toBe(true);
  });
});
