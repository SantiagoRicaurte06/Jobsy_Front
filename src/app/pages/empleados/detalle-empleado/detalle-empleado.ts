import { Component, computed, inject, input, signal, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Observable } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { EmployeeService, AuthService, OrigenService } from '../../../core/services';
import { Employee, EmployeeReview, MODALIDAD_TEXTO } from '../../../core/models';
import { ScheduleSlot } from '../../../core/services';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state';
import { IconComponent } from '../../../shared/components/icon/icon';
import { FranjaSemanaComponent } from '../../../shared/components/franja-semana/franja-semana';
import { CopPipe } from '../../../shared/pipes';
import { mensajeDe } from '../../../core/utils/errores';

import { HoraPipe } from '../../../shared/pipes/hora.pipe';

@Component({
  selector: 'jobsy-employee-detail',
  standalone: true,
  imports: [HoraPipe, IconComponent, RouterLink, RatingStarsComponent, LoadingSpinnerComponent, EmptyStateComponent, DatePipe, FranjaSemanaComponent, CopPipe],
  templateUrl: './detalle-empleado.html',
  styleUrl: './detalle-empleado.scss',
})
export class EmployeeDetailPage implements OnInit {
  /** Vuelve a la pantalla de origen (con sus filtros) o a la lista general. */
  readonly volver = inject(OrigenService).volver('/empleados', 'Todas las personas');
  readonly modalidadTexto = MODALIDAD_TEXTO;
  private employeeService = inject(EmployeeService);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly id = input.required<string>();

  /** Solo los usuarios con sesion pueden dejar una calificacion. */
  readonly isLoggedIn = this.auth.isLoggedIn;
  readonly rol = this.auth.role;
  /** Sin sesion se ofrece (lleva al login); un empleado tambien contrata, salvo a si mismo (MID#60). */
  puedeContratar(id: string): boolean {
    const r = this.rol();
    return !r || r === 'empleador' || (r === 'empleado' && this.auth.user()?.id !== id);
  }

  readonly employee = signal<Employee | undefined>(undefined);
  readonly cargando = signal(true);

  /** Resenas recibidas, tal como las guarda el servidor. */
  readonly resenas = signal<EmployeeReview[]>([]);

  /** Franjas en las que esa persona puede trabajar. */
  readonly disponibilidad = signal<ScheduleSlot[]>([]);
  readonly diasDisponibles = computed(() => this.disponibilidad().map((f) => f.dia));

  // ---- Guardar perfil ----
  readonly guardado = signal(false);
  readonly guardando = signal(false);
  readonly errorGuardado = signal('');

  ngOnInit(): void {
    if (this.isLoggedIn()) {
      this.employeeService.saved().subscribe({
        next: (lista) => this.guardado.set(lista.some((e) => e.id === this.id())),
        error: () => this.guardado.set(false),
      });
    }

    this.employeeService.getById(this.id()).subscribe({
      next: (e) => {
        this.employee.set(e);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });

    this.employeeService.reviews(this.id()).subscribe({
      next: (r) => this.resenas.set(r ?? []),
      error: () => this.resenas.set([]),
    });

    this.employeeService.availability(this.id()).subscribe({
      next: (d) => this.disponibilidad.set(d ?? []),
      error: () => this.disponibilidad.set([]),
    });
  }

  /** Guarda o quita el perfil de la lista del usuario; sin sesion, lleva al login. */
  alternarGuardado(): void {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/auth/login'], { queryParams: { redirect: this.router.url } });
      return;
    }
    const quitar = this.guardado();
    this.guardando.set(true);
    this.errorGuardado.set('');
    const peticion: Observable<unknown> = quitar
      ? this.employeeService.unsave(this.id())
      : this.employeeService.save(this.id());
    peticion.subscribe({
      next: () => {
        this.guardado.set(!quitar);
        this.guardando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        this.errorGuardado.set(mensajeDe(e, 'No pudimos guardar el perfil. Intenta de nuevo.'));
      },
    });
  }
}
