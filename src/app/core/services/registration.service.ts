import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { UserRole, WorkModality } from '../models';
import { AuthService } from './auth.service';

/** Datos que se van acumulando durante el onboarding por pasos. */
export interface RegistrationDraft {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  /**
   * Token de alta con Google (MID#31, Front#74): con el, el correo viene
   * verificado por Google y la cuenta se crea sin contrasena. Vence en 30 min.
   */
  googleToken: string;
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
  nombre: '', apellido: '', email: '', password: '', googleToken: '', rol: null,
  nacionalidad: '', genero: '', fechaNacimiento: '', documento: '',
  modalidades: [], experiencia: '', aniosExperiencia: null, especialidades: [],
  ciudad: '', barrio: '', fotoUrl: '',
};

/** Clave del borrador en sessionStorage (se borra al cerrar la pestaña). */
export const CLAVE_BORRADOR = 'jobsy.registro';

/**
 * Lo unico que se guarda del borrador (Jobsy_Front#94). Fuera: la contraseña,
 * la credencial de Google, el numero de documento (se guarda en el servidor
 * al pasar el paso 1 y se relee de alli, Jobsy_Front#122) y la foto.
 */
const GUARDABLES: (keyof RegistrationDraft)[] = [
  'nombre', 'apellido', 'email', 'rol', 'nacionalidad', 'genero', 'fechaNacimiento',
  'modalidades', 'experiencia', 'aniosExperiencia', 'especialidades', 'ciudad', 'barrio',
];

function leerBorrador(): Partial<RegistrationDraft> {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR) ?? '{}');
  } catch {
    return {};
  }
}

/**
 * Estado del asistente de registro. Cada paso lo actualiza mientras se
 * escribe, asi que avanzar, retroceder o recargar no pierde lo escrito.
 * Se limpia al terminar y al cerrar sesion.
 */
@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private _draft = signal<RegistrationDraft>({ ...EMPTY, ...leerBorrador() });
  private auth = inject(AuthService);

  readonly draft = this._draft.asReadonly();
  readonly rol = computed(() => this._draft().rol ?? this.auth.role());

  constructor() {
    effect(() => {
      const d = this._draft();
      const guardar = Object.fromEntries(GUARDABLES.map((k) => [k, d[k]]));
      try {
        sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(guardar));
      } catch {
        // Sin almacenamiento el asistente sigue funcionando en memoria.
      }
    });
  }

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
    try {
      sessionStorage.removeItem(CLAVE_BORRADOR);
    } catch {
      // nada que borrar
    }
  }

  /** Primer paso incompleto antes de `paso` (1, 2 o 3), o null si se puede entrar. */
  pasoPendiente(paso: number): string | null {
    const d = this._draft();
    if (paso >= 2 && (!d.genero || !d.fechaNacimiento || !d.documento)) return '/registro/paso-1';
    if (paso >= 3 && this.rol() !== 'empleador' && !d.modalidades.length) return '/registro/paso-2';
    return null;
  }
}