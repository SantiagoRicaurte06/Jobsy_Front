import { Component, computed, input, output } from '@angular/core';
import { DIAS_SEMANA, DIA_INICIAL, DIA_NOMBRE, DiaSemana } from '../../../core/utils/horario';
import { Semana } from '../../../core/utils/semana';

export interface CambioSemana {
  oficio: string | null;
  semana: Semana | null;
}

/**
 * Barra "Tu semana" de la lista de personas: oficio y días (sin horas,
 * MID#72). Es la misma semana que se arma en la portada; la página la guarda
 * en la URL.
 */
@Component({
  selector: 'jobsy-tu-semana',
  standalone: true,
  imports: [],
  templateUrl: './tu-semana.html',
  styleUrl: './tu-semana.scss',
})
export class TuSemanaComponent {
  readonly oficios = input<string[]>([]);
  readonly oficio = input<string | null>(null);
  readonly semana = input<Semana | null>(null);
  readonly titulo = input('Tu semana');

  readonly cambio = output<CambioSemana>();

  readonly dias7 = DIAS_SEMANA;
  readonly inicial = DIA_INICIAL;
  readonly nombreDia = DIA_NOMBRE;

  readonly dias = computed(() => this.semana()?.dias ?? []);
  readonly hayAlgo = computed(() => !!this.oficio() || this.dias().length > 0);

  private emitir(oficio: string | null, dias: DiaSemana[]): void {
    const orden = DIAS_SEMANA.filter((d) => dias.includes(d));
    this.cambio.emit({ oficio, semana: orden.length ? { dias: orden } : null });
  }

  alternarOficio(o: string): void {
    this.emitir(this.oficio() === o ? null : o, this.dias());
  }

  alternarDia(d: DiaSemana): void {
    const ds = this.dias();
    this.emitir(this.oficio(), ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]);
  }

  limpiar(): void {
    this.cambio.emit({ oficio: null, semana: null });
  }
}
