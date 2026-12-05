import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { EmployeeService } from '../../../core/services';
import { EmpleadorPublico, EmployeeReview } from '../../../core/models';
import { mensajeDe } from '../../../core/utils/errores';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';

/** Perfil público del empleador: datos sin contacto, ofertas, contrataciones y reseñas (MID#83). */
@Component({
  selector: 'jobsy-detalle-empleador',
  standalone: true,
  imports: [DatePipe, RatingStarsComponent, LoadingSpinnerComponent],
  templateUrl: './detalle-empleador.html',
  styleUrl: './detalle-empleador.scss',
})
export class DetalleEmpleadorPage implements OnInit {
  readonly id = input.required<string>();
  private empleados = inject(EmployeeService);
  readonly empleador = signal<EmpleadorPublico | null>(null);
  readonly resenas = signal<EmployeeReview[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    forkJoin([this.empleados.empleador(this.id()), this.empleados.resenasEmpleador(this.id())]).subscribe({
      next: ([e, r]) => {
        this.empleador.set(e);
        this.resenas.set(r ?? []);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(e?.status === 404 ? 'Este perfil no existe o no es público.' : mensajeDe(e, 'No pudimos cargar el perfil.'));
        this.cargando.set(false);
      },
    });
  }
}
