import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { seguirCambios } from '../../../core/utils/cambios';
import * as R from '../../../core/validation/reglas';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { switchMap } from 'rxjs';
import { SettingsService, UserSettings, AuthService } from '../../../core/services';
import { CopPipe } from '../../../shared/pipes';
import { ResumenBaja } from '../../../core/services/settings.service';
import { IconComponent } from '../../../shared/components/icon/icon';
import { mensajeDe } from '../../../core/utils/errores';
import { DobleFactorComponent } from '../doble-factor/doble-factor';

/** Valores de partida mientras llega la respuesta del servidor. */
const POR_DEFECTO: UserSettings = {
  perfilPublico: true,
  mostrarCorreo: false,
  mostrarTelefono: false,
  hvVisible: true,
  aparecerBusquedas: true,
  mostrarUbicacion: false,
  dobleFactor: false,
  notifCorreo: true,
  notifPlataforma: true,
  notifNuevasOfertas: true,
  notifActualizaciones: false,
  notifMensajes: true,
  notifPostulaciones: true,
};

/**
 * Preferencias de la cuenta.
 *
 * Antes todo vivia en memoria: el boton de guardar solo encendia un indicador
 * verde, el formulario de contrasena validaba sin cambiar nada y el boton de
 * eliminar la cuenta no hacia nada.
 */
import { CoincideComponent } from '../../../shared/components/coincide/coincide';

@Component({
  selector: 'jobsy-settings',
  standalone: true,
  imports: [CoincideComponent, DobleFactorComponent, IconComponent, FormsModule, CopPipe],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.scss',
})
export class SettingsPage implements OnInit {
  private settings = inject(SettingsService);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly valores = signal<UserSettings>({ ...POR_DEFECTO });
  /** Cambios sin guardar en las preferencias (Jobsy_Front#97). */
  private readonly cambios = seguirCambios(() => this.valores());
  readonly hayCambios = this.cambios.hayCambios;
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly guardado = signal(false);
  readonly error = signal('');

  // ---- Seguridad ----
  readonly passwordActual = signal('');
  readonly passwordNueva = signal('');
  readonly passwordConfirm = signal('');
  readonly requisitos = computed(() => R.requisitosPassword(this.passwordNueva()));
  readonly errorPassword = signal('');
  readonly passwordCambiada = signal(false);

  // ---- Baja ----
  readonly confirmandoBaja = signal(false);
  readonly passwordBaja = signal('');
  readonly errorBaja = signal('');

  ngOnInit(): void {
    this.settings.load().subscribe({
      next: (v) => {
        this.valores.set(v);
        this.cambios.marcar();
        this.cargando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos cargar tus preferencias.'));
      },
    });
  }

  /** Cambia una preferencia concreta del objeto. */
  set<K extends keyof UserSettings>(campo: K, valor: UserSettings[K]): void {
    this.valores.update((v) => ({ ...v, [campo]: valor }));
  }

  guardar(): void {
    this.guardando.set(true);
    this.error.set('');
    this.settings.save(this.valores()).subscribe({
      next: (v) => {
        this.valores.set(v);
        this.cambios.marcar();
        this.guardando.set(false);
        this.guardado.set(true);
        setTimeout(() => this.guardado.set(false), 2500);
      },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        this.error.set(mensajeDe(e, 'No pudimos guardar tus preferencias.'));
      },
    });
  }

  /** Peticion en curso: el doble clic no manda dos (Jobsy_Front#97). */
  readonly cambiandoPassword = signal(false);
  readonly dandoDeBaja = signal(false);

  cambiarPassword(): void {
    if (this.cambiandoPassword()) return;
    this.passwordCambiada.set(false);

    const errPassword = R.password(this.passwordNueva());
    if (errPassword) {
      this.errorPassword.set(errPassword);
      return;
    }
    if (this.passwordNueva() !== this.passwordConfirm()) {
      this.errorPassword.set('Las contraseñas no coinciden.');
      return;
    }
    this.errorPassword.set('');

    const nueva = this.passwordNueva();
    this.cambiandoPassword.set(true);
    this.settings.changePassword(this.passwordActual(), nueva).pipe(
      // El servidor revoca las sesiones abiertas, esta incluida: se entra de nuevo con la nueva.
      switchMap(() => this.auth.login({ usuario: this.auth.user()?.email ?? '', password: nueva })),
    ).subscribe({
      next: (r) => {
        this.cambiandoPassword.set(false);
        // Con verificacion en dos pasos el nuevo login pide codigo: se entra de nuevo.
        if (r.desafio) {
          this.auth.logout(false);
          this.router.navigate(['/auth/login'], { queryParams: { motivo: 'sesion' } });
          return;
        }
        this.passwordActual.set('');
        this.passwordNueva.set('');
        this.passwordConfirm.set('');
        this.passwordCambiada.set(true);
        setTimeout(() => this.passwordCambiada.set(false), 3000);
      },
      error: (e: HttpErrorResponse) => {
        this.cambiandoPassword.set(false);
        this.errorPassword.set(mensajeDe(e, 'No pudimos cambiar tu contraseña.'));
      },
    });
  }

  // ---- Baja de la cuenta ----

  /** Lo que pasara con la baja; se pide antes de dejar confirmar (MID#62). */
  readonly resumenBaja = signal<ResumenBaja | null>(null);

  pedirBaja(): void {
    this.confirmandoBaja.set(true);
    this.passwordBaja.set('');
    this.errorBaja.set('');
    this.resumenBaja.set(null);
    this.settings.resumenBaja().subscribe({
      next: (r) => this.resumenBaja.set(r),
      error: (e: HttpErrorResponse) => this.errorBaja.set(mensajeDe(e, 'No pudimos revisar tu cuenta. Intenta de nuevo.')),
    });
  }

  cancelarBaja(): void {
    this.confirmandoBaja.set(false);
  }

  confirmarBaja(): void {
    if (!this.passwordBaja()) {
      this.errorBaja.set('Escribe tu contraseña para confirmar.');
      return;
    }
    if (this.dandoDeBaja()) return;
    this.dandoDeBaja.set(true);
    this.settings.deleteAccount(this.passwordBaja()).subscribe({
      next: () => {
        this.auth.logout(false); // la baja ya revoco el token
        this.router.navigate(['/']);
      },
      error: (e: HttpErrorResponse) => {
        this.dandoDeBaja.set(false);
        this.errorBaja.set(mensajeDe(e, 'No pudimos dar de baja tu cuenta.'));
      },
    });
  }
}
