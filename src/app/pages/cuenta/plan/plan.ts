import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SubscriptionService } from '../../../core/services';
import { Plan, Subscription } from '../../../core/models';
import { CopPipe } from '../../../shared/pipes';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';
import { AvisoDemoComponent } from '../../../shared/components/aviso-demo/aviso-demo';
import { mensajeDe } from '../../../core/utils/errores';

@Component({
  selector: 'jobsy-account-plan',
  standalone: true,
  imports: [AvisoDemoComponent, IconComponent, CopPipe, LoadingSpinnerComponent, DatePipe],
  templateUrl: './plan.html',
  styleUrl: './plan.scss',
})
export class AccountPlanPage implements OnInit {
  private subscriptionService = inject(SubscriptionService);

  readonly plans = signal<Plan[]>([]);
  readonly current = signal<Subscription | null>(null);
  readonly cargando = signal(true);
  /** Antes un fallo dejaba el spinner para siempre o el boton en «cambiando» (Front#88). */
  readonly errorCarga = signal('');
  readonly cambiando = signal<string | null>(null);

  /** Nombre del plan suscrito, resuelto contra el listado de planes. */
  readonly currentPlanName = computed(
    () => this.plans().find((p) => p.id === this.current()?.planId)?.nombre ?? 'Plan actual',
  );

  ngOnInit(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.subscriptionService.plans().subscribe({
      next: (p) => {
        this.plans.set(p);
        this.cargando.set(false);
      },
      error: (e) => {
        this.errorCarga.set(mensajeDe(e, 'No pudimos cargar los planes.'));
        this.cargando.set(false);
      },
    });

    this.subscriptionService.current().subscribe({ next: (s) => this.current.set(s), error: () => {} });
  }

  esActual(planId: string): boolean {
    return this.current()?.planId === planId;
  }

  cambiar(planId: string): void {
    this.cambiando.set(planId);
    this.errorCarga.set('');
    this.subscriptionService.subscribe(planId).subscribe({
      next: (s) => {
        this.current.set(s);
        this.cambiando.set(null);
      },
      error: (e) => {
        this.errorCarga.set(mensajeDe(e, 'No pudimos cambiar tu plan.'));
        this.cambiando.set(null);
      },
    });
  }
}
