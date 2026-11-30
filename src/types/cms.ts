export type HostType = 'Guía Individual' | 'Agencia';
export type HostInsignia = 'Pionero' | 'Élite' | 'Verificado';
export type HostStatus = 'Activo' | 'Pendiente de verificación' | 'Inactivo';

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
}

export type ElementType = 'Fuego' | 'Agua' | 'Tierra' | 'Aire' | 'Espíritu';
export type DifficultyType = 'Principiante' | 'Intermedio' | 'Exigente';

export interface Experience {
  id: string;
  titulo: string;
  destino: string;
  elemento: ElementType;
  precioGTQ: number;
  fechaSalida: string;
  duracion: string;
  cuposTotales: number;
  cuposDisponibles: number;
  dificultad: DifficultyType;
  imagenPrincipal: string;
  descripcion: string;
  incluye: string[];
  anfitrionesIds: string[];
  destacada: boolean;
  idealParaGrupo: boolean;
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
