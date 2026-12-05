import { Component, computed, input } from '@angular/core';

/** null mientras la confirmación está vacía; si no, si coincide con la contraseña. */
export function coinciden(password: string, confirm: string): boolean | null {
  return confirm ? password === confirm : null;
}

/**
 * Dice en vivo, bajo el campo de confirmación, si las dos contraseñas
 * coinciden (Front#121). Solo opina cuando la confirmación tiene algo; el
 * envío sigue validando todo. La confirmación no viaja al servidor.
 */
@Component({
  selector: 'jobsy-coincide',
  standalone: true,
  template: `
    <p [id]="id()" class="texto_mini coincide" [class.error]="estado() === false" [class.coincide--ok]="estado() === true" aria-live="polite">
      @if (estado() === true) { ✓ Las contraseñas coinciden }
      @if (estado() === false) { Las contraseñas no coinciden. }
    </p>
  `,
  styles: `.coincide { margin: .25rem 0 0; min-height: 1.2em; } .coincide--ok { color: #15803d; }`,
})
export class CoincideComponent {
  readonly password = input.required<string>();
  readonly confirm = input.required<string>();
  readonly id = input('coincide');
  readonly estado = computed(() => coinciden(this.password(), this.confirm()));
}
