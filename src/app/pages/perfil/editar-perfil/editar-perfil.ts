import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, EmployeeService, ProfileService } from '../../../core/services';
import { User } from '../../../core/models';
import * as R from '../../../core/validation/reglas';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner';
import { IconComponent } from '../../../shared/components/icon/icon';

@Component({
  selector: 'jobsy-edit-profile',
  standalone: true,
  imports: [IconComponent, FormsModule, RouterLink, LoadingSpinnerComponent],
  templateUrl: './editar-perfil.html',
  styleUrl: './editar-perfil.scss',
})
export class EditProfilePage implements OnInit {
  private profileService = inject(ProfileService);
  private auth = inject(AuthService);
  private employeeService = inject(EmployeeService);
  /** Solo el empleado tiene descripcion publica. */
  private esEmpleado = false;
  private router = inject(Router);

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly guardado = signal(false);
  readonly error = signal('');
  readonly intentado = signal(false);

  readonly nombre = signal('');
  readonly apellido = signal('');
  readonly email = signal('');
  readonly telefono = signal('');
  readonly ciudad = signal('');
  readonly descripcion = signal('');
  readonly especialidades = signal<string[]>([]);

  readonly ciudades = R.CIUDADES;

  // El telefono es opcional, pero si se escribe tiene que ser valido.
  readonly errores = computed(() => ({
    nombre: R.nombrePersona('El nombre', this.nombre()),
    apellido: R.nombrePersona('El apellido', this.apellido()),
    telefono: this.telefono().trim() ? R.telefono(this.telefono()) : null,
    descripcion: R.texto('La descripción', this.descripcion(), 0, 1000),
  }));
  readonly opcionesEspecialidad = [
    'Limpieza profunda', 'Cocina', 'Planchado', 'Zonas verdes',
    'Cuidado de niños', 'Cuidado de adultos', 'Mascotas', 'Bioseguridad',
  ];

  ngOnInit(): void {
    this.profileService.me().subscribe((u) => {
      if (u) {
        this.nombre.set(u.nombre);
        this.apellido.set(u.apellido);
        this.email.set(u.email);
        this.telefono.set(u.telefono ?? '');
        this.ciudad.set(u.ciudad ?? 'Yopal');
        this.esEmpleado = u.rol === 'empleado';
        if (this.esEmpleado) {
          this.employeeService.getById(u.id).subscribe((e) => {
            this.descripcion.set(e?.descripcion ?? '');
            this.especialidades.set(this.aOpciones(e?.especialidades ?? []));
          });
        }
      }
      this.cargando.set(false);
    });
  }

  /**
   * La base guarda nombres largos ("Cocina y alimentación") y el formulario
   * usa los cortos ("Cocina"): mismo criterio que idEspecialidad en el mid.
   */
  private aOpciones(nombres: string[]): string[] {
    const n = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    return this.opcionesEspecialidad.filter((o) =>
      nombres.some((x) => n(x) === n(o) || n(x).startsWith(n(o) + ' ')),
    );
  }

  toggleEspecialidad(e: string): void {
    this.especialidades.update((list) =>
      list.includes(e) ? list.filter((x) => x !== e) : [...list, e],
    );
  }

  submit(): void {
    this.intentado.set(true);
    if (Object.values(this.errores()).some((e) => e)) {
      this.error.set('Revisa los campos marcados.');
      return;
    }
    this.error.set('');
    this.guardando.set(true);

    this.profileService
      .update({
        nombre: this.nombre().trim(),
        apellido: this.apellido().trim(),
        telefono: this.telefono(),
        ciudad: this.ciudad(),
        // Antes se capturaba y no se enviaba: la descripcion nunca se guardaba.
        ...(this.esEmpleado ? { descripcion: this.descripcion().trim(), especialidades: this.especialidades() } : {}),
      } as Partial<User>)
      .subscribe({
        next: (user) => {
          this.auth.actualizarUsuario(user);
          this.guardando.set(false);
          this.guardado.set(true);
          setTimeout(() => this.router.navigate(['/app/perfil']), 1200);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(err?.error?.error?.mensaje ?? 'No pudimos guardar los cambios.');
          this.guardando.set(false);
        },
      });
  }
}
