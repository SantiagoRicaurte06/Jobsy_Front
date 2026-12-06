import { Component, effect, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../icon/icon';

/** Barra de búsqueda con ciudad opcional. Puede arrancar con valores de la URL. */
@Component({
  selector: 'jobsy-search-bar',
  standalone: true,
  imports: [IconComponent, FormsModule],
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss',
})
export class SearchBarComponent {
  readonly placeholder = input('Buscar por tipo de servicio, cargo…');
  readonly showCity = input(true);
  readonly terminoInicial = input('');
  readonly ciudadInicial = input('');

  readonly buscar = output<{ termino: string; ciudad: string }>();
  /** Al escribir o borrar, con pausa de 300 ms y solo si el texto cambió (Front#119). */
  readonly cambio = output<{ termino: string; ciudad: string }>();
  private readonly escrito = new Subject<void>();

  readonly termino = signal('');
  readonly ciudad = signal('');

  constructor() {
    effect(() => this.termino.set(this.terminoInicial() ?? ''));
    effect(() => this.ciudad.set(this.ciudadInicial() ?? ''));
    const clave = (v: { termino: string; ciudad: string }) => `${v.termino.trim().toLowerCase()}|${v.ciudad.trim().toLowerCase()}`;
    this.escrito.pipe(
      debounceTime(300),
      map(() => ({ termino: this.termino(), ciudad: this.ciudad() })),
      distinctUntilChanged((a, b) => clave(a) === clave(b)),
      takeUntilDestroyed(),
    ).subscribe((v) => this.cambio.emit(v));
  }

  escribir(campo: 'termino' | 'ciudad', valor: string): void {
    this[campo].set(valor);
    this.escrito.next();
  }

  submit(): void {
    this.buscar.emit({ termino: this.termino(), ciudad: this.ciudad() });
  }
}
