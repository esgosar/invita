export type HostType = 'Guía Individual' | 'Agencia';
export type HostInsignia = 'Pionero' | 'Élite' | 'Verificado';
export type HostStatus = 'Activo' | 'Pendiente de verificación' | 'Inactivo';

export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'whatsapp'
  | 'website';

export interface SocialLinkItem {
  platform: SocialPlatform;
  label: string;
  href: string;
}

export interface Host {
  id: string;
  tipo: HostType;
  nombre: string;
  insignia: HostInsignia;
  especialidad: string;
  fotoUrl: string;
  biografia: string;
  rating: number;
  exploradoresAtendidos: number;
  estado: HostStatus;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  whatsappNumber?: string;
  websiteUrl?: string;
  /** Idiomas que habla el guía o la agencia. */
  idiomas?: string[];
  /** Sólo agencias: guías que forman parte de su staff. */
  staffIds?: string[];
}

export type ElementType = 'Fuego' | 'Agua' | 'Tierra' | 'Aire' | 'Espíritu';
export type DifficultyType = 'Principiante' | 'Intermedio' | 'Exigente';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface DeparturePoint {
  id: string;
  nombre: string;
  lat: number;
  lng: number;
  /** Hora de salida desde este punto, "HH:MM" en 24 h. */
  hora?: string;
}

/**
 * Cómo se reserva:
 *  - individual: una sola persona, experiencia privada.
 *  - privado: grupo privado; una reserva ocupa todos los cupos de la fecha.
 *  - publico: grupo público; cada persona reserva su lugar y comparte con otras.
 */
export type TipoReserva = 'individual' | 'privado' | 'publico';

/** Una modalidad de la experiencia (p. ej. Amanecer, Atardecer, Camping). */
export interface ExperienceModalidad {
  id: string;
  nombre: string;
  desc?: string;
  duracion: string;
  /** Precio por persona según el punto de recogida (id del punto → GTQ). */
  precios: Record<string, number>;
  /** Precio por punto según el tipo de reserva (si no, se usa `precios`). */
  preciosTipo?: Partial<Record<TipoReserva, Record<string, number>>>;
  itinerario?: Array<{
    dia: number;
    titulo: string;
    eventos: Array<[string, string, string]>;
  }>;
}

export interface Experience {
  id: string;
  titulo: string;
  destino: string;
  lugar?: string;
  /** Coordenadas exactas del destino elegidas en el mapa. */
  destinoCoord?: GeoPoint;
  /** Elemento principal (el primero de `elementos`). Se mantiene por compatibilidad. */
  elemento: ElementType;
  /** Todos los elementos que definen la experiencia. */
  elementos?: ElementType[];
  incluyeTransporte?: boolean;
  /** Puntos de salida en el orden en que se recorren. */
  puntosSalida?: DeparturePoint[];
  /** Hora de llegada al destino (o de inicio si no hay transporte), "HH:MM". */
  horaDestino?: string;
  /** Hora en que termina la experiencia, "HH:MM". */
  horaFin?: string;
  precioGTQ: number;
  fechaSalida: string;
  duracion: string;
  cuposTotales: number;
  cuposDisponibles: number;
  dificultad: DifficultyType;
  /** Nivel de exigencia libre de 0 a 100 (la `dificultad` se deriva de aquí). */
  exigencia?: number;
  /** Duración en días cuando la experiencia dura uno o más días. */
  duracionDias?: number;
  /** Duración en horas cuando dura menos de un día. */
  duracionHoras?: number;
  edadMin?: number;
  edadMax?: number;
  /** Qué debe llevar el explorador. */
  llevar?: string[];
  /** Precio por persona de cada tipo de reserva ofrecido (individual = precio total). */
  tiposReserva?: Partial<Record<TipoReserva, number>>;
  /** Oculta: no aparece en el sitio público (sí en el panel). */
  oculta?: boolean;
  /** Calculado por el servidor: cupos ocupados por fecha ("YYYY-MM-DD" → n). */
  ocupacion?: Record<string, number>;
  /** Modalidades con su precio por punto e itinerario propio. */
  modalidadesDetalle?: ExperienceModalidad[];
  destacados?: string[];
  noIncluye?: string[];
  restricciones?: string[];
  cancelacion?: string;
  /** Idiomas en los que se ofrece (si no, se usan los del anfitrión). */
  idiomas?: string[];
  imagenPrincipal: string;
  galeriaImagenes?: string[];
  seRepite?: boolean;
  fechasRepeticion?: string[];
  esMenorAUnDia?: boolean;
  horariosDisponibles?: string[];
  descripcion: string;
  incluye: string[];
  anfitrionesIds: string[];
  invitacionesPendientesIds?: string[];
  /** @deprecated Ya no se edita desde el panel. */
  destacada?: boolean;
  /** @deprecated Ya no se edita desde el panel. */
  idealParaGrupo?: boolean;
  rating?: number;
  resenas?: number;
}

export type WorkspaceView = 'public' | 'experiences' | 'hosts';

export interface CmsBackupPayload {
  version: string;
  exportedAt: string;
  platform: string;
  hosts: Host[];
  experiences: Experience[];
}

export interface ImagePreset {
  label: string;
  url: string;
  category: 'experience' | 'host';
}

export interface AuthSession {
  role: 'admin' | 'host';
  username: string;
  label: string;
  hostId?: string;
}

export interface HostAccountSummary {
  hostId: string;
  username: string;
  label?: string;
  /** env: definida en HOST_ACCOUNTS de Cloudflare · db: creada desde el panel */
  source: 'env' | 'db';
}


export type ReservaEstado = 'pendiente_pago' | 'pagada' | 'cancelada';

export interface ReservaCliente {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
}

export interface ReservaHistorial {
  estado: ReservaEstado;
  fecha: string;
  por?: string;
}

/** Datos que envía el sitio público al reservar. */
export interface NuevaReserva {
  experienciaId: string;
  tipo?: TipoReserva;
  /** Fecha de salida "YYYY-MM-DD". */
  fecha: string;
  horario?: string;
  modalidad: string;
  puntoSalida: string;
  personas: number;
  precioUnitario: number;
  total: number;
  aPagar: number;
  plan: 'total' | 'anticipo';
  metodoPago: 'tarjeta' | 'transferencia';
  cliente: ReservaCliente;
  nota?: string;
}

export interface Reserva extends NuevaReserva {
  codigo: string;
  /** Cupos que ocupa (en grupo privado o individual: todos los de la fecha). */
  cuposOcupados?: number;
  estado: ReservaEstado;
  experienciaTitulo: string;
  experienciaImagen?: string;
  experienciaDestino?: string;
  /** Anfitriones de la experiencia al momento de reservar. */
  anfitrionesIds: string[];
  creadaEn: string;
  actualizadaEn: string;
  historial: ReservaHistorial[];
}

/** Lo que ve cualquiera que tenga el código (datos de contacto enmascarados). */
export interface ReservaPublica {
  codigo: string;
  estado: ReservaEstado;
  experienciaId: string;
  experienciaTitulo: string;
  experienciaImagen?: string;
  experienciaDestino?: string;
  tipo?: TipoReserva;
  fecha: string;
  horario?: string;
  modalidad: string;
  puntoSalida: string;
  personas: number;
  total: number;
  aPagar: number;
  plan: 'total' | 'anticipo';
  metodoPago: 'tarjeta' | 'transferencia';
  clienteNombre: string;
  correoParcial: string;
  creadaEn: string;
  actualizadaEn: string;
  historial: ReservaHistorial[];
}

/** Persona interesada en una experiencia que todavía no tiene fecha. */
export interface NuevoInteres {
  experienciaId: string;
  nombre: string;
  contacto: string;
  personas: number;
  tipo?: TipoReserva;
  mensaje?: string;
}

export interface Interes extends NuevoInteres {
  id: string;
  experienciaTitulo: string;
  anfitrionesIds: string[];
  creadaEn: string;
}
