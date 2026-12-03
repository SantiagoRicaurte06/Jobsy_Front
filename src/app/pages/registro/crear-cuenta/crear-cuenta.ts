
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegistrationService } from '../../../core/services';
import { enfocarPrimerError } from '../../../core/utils/errores';
import * as R from '../../../core/validation/reglas';
import { EMPRESA } from '../../legal/textos';

@Component ({
  selector: 'jobsy-create-account',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './crear-cuenta.html',
  styleUrl: './crear-cuenta.scss',
})
export class CreateAccountPage {
  private registration = inject(RegistrationService);
  private router = inject(Router);

  readonly nombre = signal('');
  readonly apellido = signal('')
  readonly email = signal('')
  readonly password = signal('')
  readonly confirm = signal('')
  readonly requisitos = computed(() => R.requisitosPassword(this.password()));
  readonly aceptaTerminos = signal(false);
  readonly aceptaDatos = signal(false);
  readonly responsable = EMPRESA.razonSocial;
  readonly correoDatos = EMPRESA.correoDatos;
  readonly error = signal('');

  /** Error de cada campo, debajo del campo (Jobsy_Front#88). */
  readonly errores = signal<Record<string, string | null>>({});

  submit(): void {
    const e: Record<string, string | null> = {
      nombre: this.nombre() ? R.nombrePersona('El nombre', this.nombre()) : 'Escribe tu nombre.',
      apellido: this.apellido() ? R.nombrePersona('El apellido', this.apellido()) : 'Escribe tu apellido.',
      email: this.email() ? R.correo(this.email()) : 'Escribe tu correo electrónico.',
      password: this.password() ? R.password(this.password()) : 'Crea una contraseña.',
      confirm: this.password() !== this.confirm() ? 'Las contraseñas no coinciden.' : null,
      // Son dos autorizaciones distintas: cada una con su casilla (Ley 1581).
      aceptaciones: !this.aceptaTerminos() || !this.aceptaDatos()
        ? 'Debes aceptar los términos y condiciones y autorizar el tratamiento de tus datos.' : null,
    };
    this.errores.set(e);
    const n = Object.values(e).filter(Boolean).length;
    if (n) {
      this.error.set(n === 1 ? 'Revisa el campo marcado.' : `Revisa los ${n} campos marcados.`);
      enfocarPrimerError(e, { aceptaciones: 'aceptaTerminos' });
      return;
    }
    this.error.set('');

    this.registration.patch({
      nombre: this.nombre(),
      apellido: this.apellido(),
      email: this.email(),
      password: this.password(),
    });
    this.router.navigate(['/registro/rol']);
  }    
}
