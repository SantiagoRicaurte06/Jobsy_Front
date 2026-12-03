import { Injectable, signal, computed, inject } from '@angular/core';
import { UserRole, WorkModality } from '../models';
import { AuthService } from './auth.service';

/** Datos que se van acumulando durante el onboarding por pasos. */
export interface RegistrationDraft {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  rol: UserRole | null;
  // Paso 1 — datos personales
  nacionalidad: string;
  genero: string;
  fechaNacimiento: string;
  documento: string;
  // Paso 2 — trabajo
  modalidades: WorkModality[];
  experiencia: string;
  /** Años de experiencia (0-60), aparte del texto libre. */
  aniosExperiencia: number | null;
  especialidades: string[];
  // Paso 3 — ubicacion
  ciudad: string;
  barrio: string;
  distanciaKm: number;
  fotoUrl: string;
}

/**
 * Registro ya persistido (simula el documento que guardaria Usuarios_Api).
 * Reune todo lo capturado en el formulario mas los campos que genera el backend.
 */
export interface UsuarioRegistrado extends RegistrationDraft {
  id: string;
  fechaRegistro: string;
  verificado: boolean;
}

const EMPTY: RegistrationDraft = {
  nombre: '', apellido: '', email: '', password: '', rol: null,
  nacionalidad: '', genero: '', fechaNacimiento: '', documento: '',
  modalidades: [], experiencia: '', aniosExperiencia: null, especialidades: [],
  ciudad: '', barrio: '', distanciaKm: 5, fotoUrl: '',
};

/**
 * Estado del asistente de registro.
 * Vive mientras el usuario recorre /registro/*; se limpia al terminar.
 */
@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private _draft = signal<RegistrationDraft>({ ...EMPTY });
  private auth = inject(AuthService);

  readonly draft = this._draft.asReadonly();
  // Tras recargar en mitad de los pasos el borrador se pierde, pero la cuenta ya existe.
  readonly rol = computed(() => this._draft().rol ?? this.auth.role());

  /** Pasos visibles en la barra de progreso. El empleador no elige modalidad de trabajo. */
  readonly steps = computed(() =>
    this.rol() === 'empleador'
      ? ['Datos personales', 'Ubicación y foto']
      : ['Datos personales', 'Modalidad de trabajo', 'Ubicación y foto']
  );

  patch(partial: Partial<RegistrationDraft>): void {
    this._draft.update((d) => ({ ...d, ...partial }));
  }

  reset(): void {
    this._draft.set({ ...EMPTY });
  }
}