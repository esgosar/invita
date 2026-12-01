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
}

export type ElementType = 'Fuego' | 'Agua' | 'Tierra' | 'Aire' | 'Espíritu';
export type DifficultyType = 'Principiante' | 'Intermedio' | 'Exigente';

export interface Experience {
  id: string;
  titulo: string;
  destino: string;
  lugar?: string;
  elemento: ElementType;
  precioGTQ: number;
  fechaSalida: string;
  duracion: string;
  cuposTotales: number;
  cuposDisponibles: number;
  dificultad: DifficultyType;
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
  destacada: boolean;
  idealParaGrupo: boolean;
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
  source: 'env' | 'runtime';
}

