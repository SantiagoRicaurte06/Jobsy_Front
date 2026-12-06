import { WorkModality } from './job.model';

/** Usuarios_Api */
export type UserRole = 'empleador' | 'empleado' | 'admin';

export interface User {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono?: string;
  rol: UserRole;
  fotoUrl?: string;
  verificado: boolean;
  /** Confirmó el código enviado a su correo (MID#78). */
  correoVerificado?: boolean;
  ciudad?: string;
  departamento?: string;
  fechaRegistro: string;
}

export interface LoginRequest {
  usuario: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

/** Login con Google de un correo sin cuenta: datos para seguir el registro (MID#31). */
export interface RegistroGoogle {
  token: string;
  email: string;
  nombre: string;
  apellido: string;
}

/**
 * Respuesta de los logins: la sesion o, con la verificacion en dos pasos
 * activa, un `desafio` sin token: falta el codigo del correo (Front#110).
 */
export interface RespuestaLogin extends Partial<LoginResponse> {
  desafio?: string;
}

/** Respuesta de POST /login/google: sesion, desafio o el registro pendiente. */
export interface RespuestaLoginGoogle extends RespuestaLogin {
  registroGoogle?: RegistroGoogle;
}

/** GET /usuarios/doble-factor. */
export interface EstadoDobleFactor {
  activo: boolean;
  codigosRestantes: number;
}

/** Documento que el usuario sube para verificar su identidad. */
/** La hoja de vida ya no se sube como documento (Front#99): la genera el sistema. */
export type UserDocumentType = 'antecedentes' | 'foto';

export interface UserDocument {
  id: string;
  tipo: UserDocumentType;
  archivoUrl: string;
  estado: 'pendiente' | 'verificado' | 'rechazado';
  notas?: string;
  fecha?: string;
}

export interface RegisterRequest {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  rol: UserRole;
  /** Token de alta con Google (MID#31): sustituye a la contrasena. */
  credencialGoogle?: string;
  // Opcionales: el resto del asistente de registro. El middleware los guarda
  // en el usuario, su documento y (si es empleado) su perfil de empleo.
  nacionalidad?: string;
  genero?: string;
  fechaNacimiento?: string;
  documento?: string;
  ciudad?: string;
  barrio?: string;
  modalidades?: WorkModality[];
  experiencia?: string;
  aniosExperiencia?: number;
  especialidades?: string[];
  /** Documentos que acepto con las casillas del registro (quedan en la bitacora). */
  aceptaciones: { documento: string; version: string }[];
}
