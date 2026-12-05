import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService, JobService, ApplicationService, HiringService, Hiring } from '../../../core/services';
import { JobRecomendada, Application, OwnJob } from '../../../core/models';
import { JobCardComponent } from '../../../shared/components/job-card/job-card';
import { IconComponent } from '../../../shared/components/icon/icon';
import { mensajeDe } from '../../../core/utils/errores';

@Component({
  selector: 'jobsy-home-logged',
  standalone: true,
  imports: [IconComponent, RouterLink, JobCardComponent],
  templateUrl: './inicio-privado.html',
  styleUrl: './inicio-privado.scss',
})
export class HomeLoggedPage implements OnInit {
  private auth = inject(AuthService);
  private jobService = inject(JobService);
  private applicationService = inject(ApplicationService);
  private hiringService = inject(HiringService);

  readonly user = this.auth.user;
  readonly esEmpleador = computed(() => this.user()?.rol === 'empleador');

  readonly esEmpleado = computed(() => this.user()?.rol === 'empleado');
  /** Recomendadas según su perfil; null mientras cargan (MID#79). */
  readonly jobs = signal<JobRecomendada[] | null>(null);
  /** Con el servidor caido los contadores salian en 0 como si fueran datos (Front#88). */
  readonly errorCarga = signal('');
  readonly applications = signal<Application[]>([]);
  readonly misOfertas = signal<OwnJob[]>([]);
  readonly contrataciones = signal<Hiring[]>([]);

  /** Postulaciones de la empleada que siguen esperando respuesta. */
  readonly postulacionesAbiertas = computed(
    () => this.applications().filter((a) => a.estado === 'pendiente' || a.estado === 'en_revision').length,
  );
  readonly ofertasActivas = computed(() => this.misOfertas().filter((o) => o.estado === 'activa').length);
  readonly porResponder = computed(() => this.misOfertas().reduce((s, o) => s + o.pendientes, 0));
  readonly enCurso = computed(() => this.contrataciones().filter((h) => h.estado === 'activa').length);


  ngOnInit(): void {
    this.errorCarga.set('');
    const fallo = (e: unknown) => this.errorCarga.set(mensajeDe(e, 'No pudimos cargar tu resumen.'));
    this.hiringService.mine().subscribe({ next: (h) => this.contrataciones.set(h), error: fallo });
    if (this.esEmpleador()) {
      this.jobService.mine().subscribe({ next: (o) => this.misOfertas.set(o), error: fallo });
      return;
    }
    if (this.esEmpleado()) {
      this.jobService.recomendadas(3).subscribe({ next: (j) => this.jobs.set(j), error: (e) => { this.jobs.set([]); fallo(e); } });
    }
    this.applicationService.myApplications().subscribe({ next: (a) => this.applications.set(a), error: fallo });
  }
}
