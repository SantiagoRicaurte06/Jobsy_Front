
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegistrationService } from '../../../core/services';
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

  submit(): void {
    if (!this.nombre() || !this.apellido() || !this.email() || !this.password()) {
      this.error.set('Completa todos los campos.');
      return;
    }
    const invalido = R.primero(
      R.nombrePersona('El nombre', this.nombre()),
      R.nombrePersona('El apellido', this.apellido()),
      R.correo(this.email()),
    );
    if (invalido) {
      this.error.set(invalido);
      return;
    }
    const errPassword = R.password(this.password());
    if (errPassword) {
      this.error.set(errPassword);
      return;
    }
    if (this.password() !== this.confirm()) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }
    // Son dos autorizaciones distintas: cada una con su casilla (Ley 1581).
    if (!this.aceptaTerminos() || !this.aceptaDatos()) {
      this.error.set('Debes aceptar los términos y condiciones y autorizar el tratamiento de tus datos.');
      return;
    }

    this.registration.patch({
      nombre: this.nombre(),
      apellido: this.apellido(),
      email: this.email(),
      password: this.password(),
    });
    this.router.navigate(['/registro/rol']);
  }    
}
