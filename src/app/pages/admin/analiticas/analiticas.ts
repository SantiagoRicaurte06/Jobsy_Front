import { Component, computed, inject, signal, DestroyRef } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AdminService, PeriodoAnaliticas } from '../../../core/services/admin.service';
import { BarChartComponent, BarDatum } from '../../../shared/components/bar-chart/bar-chart';
import { IconComponent } from '../../../shared/components/icon/icon';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';

/**
 * Admin > Analiticas. Antes mostraba cifras escritas en el codigo y el
 * selector de periodo no cambiaba nada; ahora todo sale del MID para el
 * periodo elegido (Jobsy_Front#102).
 */
import { refrescarMientrasVisible } from '../../../core/utils/refresco';
@Component({
  selector: 'jobsy-admin-analytics',
  standalone: true,
  imports: [IconComponent, BarChartComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './analiticas.html',
  styleUrl: './analiticas.scss',
})
export class AdminAnalyticsPage {
  private admin = inject(AdminService);

  readonly periodo = signal<PeriodoAnaliticas>('30d');

  readonly periodos = [
    { value: '7d' as const, label: 'Últimos 7 días', serie: 'por día' },
    { value: '30d' as const, label: 'Últimos 30 días', serie: 'por semana' },
    { value: '12m' as const, label: 'Últimos 12 meses', serie: 'por mes' },
  ];

  readonly datos = rxResource({ params: () => this.periodo(), stream: ({ params }) => this.admin.analiticas(params) });

  // Cada 5 min y al volver a la pestaña; nunca con la pestaña oculta (MID#87).
  constructor() {
    refrescarMientrasVisible(inject(DestroyRef), () => this.datos.reload(), 300_000);
  }

  readonly agrupacion = computed(() => this.periodos.find((p) => p.value === this.periodo())!.serie);

  private serie(puntos: { etiqueta: string; valor: number }[] | undefined): BarDatum[] {
    const max = Math.max(0, ...(puntos ?? []).map((p) => p.valor));
    return (puntos ?? []).map((p) => ({ label: p.etiqueta, value: p.valor, destacado: max > 0 && p.valor === max }));
  }

  readonly usuariosNuevos = computed(() => this.serie(this.datos.value()?.usuariosNuevos));
  readonly contrataciones = computed(() => this.serie(this.datos.value()?.contrataciones));
  readonly metricas = computed(() => this.datos.value()?.metricas ?? []);
  readonly ciudades = computed(() => this.datos.value()?.ciudades ?? []);
  readonly topEmpleados = computed(() => this.datos.value()?.topEmpleados ?? []);
  readonly sinActividad = computed(() => this.metricas().every((m) => m.valor === 0));

  valor(m: { valor: number; unidad?: string; sinDatos?: boolean }): string {
    if (m.sinDatos) return 'Sin datos';
    return m.unidad === '%' ? `${m.valor}%` : m.valor.toLocaleString('es-CO');
  }

  variacion(m: { variacion: number | null; unidad?: string; sinDatos?: boolean }): string {
    if (m.sinDatos) return 'No hubo casos en el periodo';
    if (m.variacion == null) return 'Sin periodo anterior para comparar';
    const signo = m.variacion > 0 ? '+' : '';
    return `${signo}${m.variacion}${m.unidad === '%' ? ' pts' : '%'} vs. periodo anterior`;
  }
}
