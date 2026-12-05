/** Usuarios_Api — perfil de empleado */
import { WorkModality } from './job.model';
export interface Employee {
  id: string;
  /** Id de la cuenta en Core; `id` es el del perfil de empleado. */
  usuarioId?: string;
  nombre: string;
  fotoUrl?: string;
  descripcion: string;
  /** Promedio de reseñas de empleadores; sin sentido si totalResenas es 0. */
  calificacion: number;
  totalResenas: number;
  totalServicios: number;
  verificado: boolean;
  especialidades: string[];
  experiencia: string;
  ciudad: string;
  disponible: boolean;
  /** Lo que cobra por hora. Ausente si todavia no tiene perfil. */
  tarifaHora?: number;
  /** Todas las modalidades en que trabaja y sus años de experiencia. */
  modalidades?: WorkModality[];
  aniosExperiencia?: number;
}

/** Resena que un usuario deja en el perfil de un empleado. */
export interface EmployeeReview {
  id?: string;
  autor: string;
  autorId?: string;
  estrellas: number;
  texto: string;
  fecha: string;
}
