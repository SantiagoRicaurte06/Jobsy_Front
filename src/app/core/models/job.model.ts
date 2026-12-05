/** Empleo_API */

/**
 * Tamano de la vivienda. Solo magnitud.
 *
 * Antes incluia 'lujoso', que es gama y no tamano. El propio mock lo
 * desmentia: la oferta j4 se titula "Casa Grande (Lujo)" pero tenia
 * tamano: 'lujoso'. Con el tipo anterior era imposible decir que una casa es
 * grande Y de lujo; ahora la gama vive en `esLujo`.
 */
export type JobSize = 'pequeno' | 'mediano' | 'grande';

/**
 * Modalidades que el middleware sabe guardar. 'presencial' se retiro: es una
 * modalidad de lugar, no de jornada, y la base no tiene donde guardarla.
 */
export type WorkModality = 'por_horas' | 'jornada_completa' | 'fin_de_semana';

/** Textos para mostrar. En femenino porque acompanan a "casa" o "vivienda". */
export const TAMANO_TEXTO: Record<JobSize, string> = {
  pequeno: 'Pequeña',
  mediano: 'Mediana',
  grande: 'Grande',
};

/** Orden en que se ofrecen en filtros y formularios. */
export const TAMANOS: JobSize[] = ['pequeno', 'mediano', 'grande'];

/** Sin esto la vista pinta el valor crudo: "jornada_completa" con guion bajo. */
export const MODALIDAD_TEXTO: Record<WorkModality, string> = {
  por_horas: 'Por horas',
  jornada_completa: 'Jornada completa',
  fin_de_semana: 'Fin de semana',
};

/** La jornada completa se paga como salario mensual; el resto, por hora. */
export const esMensual = (m: WorkModality | null | undefined) => m === 'jornada_completa';

export const MODALIDADES: WorkModality[] = [
  'por_horas', 'jornada_completa', 'fin_de_semana',
];

export interface Job {
  id: string;
  titulo: string;
  /** Detalles del hogar y del trabajo que escribe el empleador. */
  descripcion?: string;
  /** activa | pausada | cerrada. Solo las activas admiten postulaciones. */
  estado?: string;
  tamano: JobSize;
  /** Gama alta. Independiente del tamano. */
  esLujo?: boolean;
  precioHora: number;
  /** A que periodo corresponde precioHora. El MID asume hora si falta. */
  periodoPago?: 'hora' | 'quincena' | 'mes';
  moneda: 'COP';
  horario: string;
  direccion: string;
  ciudad: string;
  modalidad: WorkModality;
  etiquetas: string[];
  imagenUrl?: string;
  esNuevo: boolean;
  empleadorId: string;
  /** Quién publicó: nombre corto y foto; enlaza a su perfil si es público (MID#83). */
  empleador?: EmpleadorResumen;
  fechaPublicacion: string;
}

/** Oferta recomendada con el porqué (MID#79). */
export interface JobRecomendada extends Job {
  motivos: string[];
}

export interface EmpleadorResumen {
  id: string;
  nombre: string;
  fotoUrl?: string;
  perfilPublico: boolean;
}

/** Perfil público del empleador (MID#83). */
export interface EmpleadorPublico {
  id: string;
  nombre: string;
  fotoUrl?: string;
  ciudad?: string;
  miembroDesde: string;
  ofertasActivas: number;
  contratacionesCompletadas: number;
  calificacion: number;
  totalResenas: number;
}

export interface JobFilters {
  tamano?: JobSize[];
  precioMin?: number;
  precioMax?: number;
  ciudad?: string;
  modalidad?: WorkModality[];
  busqueda?: string;
  /** Filtran en el MID: oficio en las etiquetas; dias (lun,mar) con al menos uno en comun. */
  oficio?: string;
  dias?: string;
}

/** Estado de una oferta que su empleador puede cambiar. */
export type OfferStatus = 'activa' | 'pausada' | 'cerrada';

/** Oferta vista por su empleador: estado, fotos y cuantas postulaciones tiene. */
export interface OwnJob extends Job {
  estado: OfferStatus;
  postulaciones: number;
  /** Postulaciones pendientes o en revision: las que esperan respuesta. */
  pendientes: number;
  fotos: string[];
}
