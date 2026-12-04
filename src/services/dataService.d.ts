import type {
  CmsBackupPayload,
  Experience,
  Host,
  Interes,
  NuevaReserva,
  NuevoInteres,
  Reserva,
  ReservaEstado,
  ReservaPublica,
} from '../types/cms';

export declare const SEED_HOSTS: Host[];
export declare const SEED_EXPERIENCES: Experience[];

export type RemoteStatus = 'unknown' | 'online' | 'empty' | 'local' | 'error';

export declare function normalizeReservationCode(raw: string): string;

export declare const dataService: {
  getHosts(): Promise<Host[]>;
  getHostById(id: string): Promise<Host | null>;
  saveHost(hostPayload: Omit<Host, 'id'> & { id?: string }): Promise<Host>;
  deleteHost(hostId: string): Promise<{ hosts: Host[]; experiences: Experience[] }>;
  getExperiences(): Promise<Experience[]>;
  getExperienceById(id: string): Promise<Experience | null>;
  saveExperience(
    expPayload: Omit<Experience, 'id'> & { id?: string; _cuposBase?: number },
  ): Promise<Experience>;
  respondCollaborationInvite(
    expId: string,
    hostId: string,
    accept: boolean,
  ): Promise<Experience[]>;
  buildDuplicateDraft(expId: string): Promise<Omit<Experience, 'id'>>;
  deleteExperience(expId: string): Promise<Experience[]>;
  importExperience(exp: Experience): Promise<Experience>;
  exportDatabaseJson(): Promise<CmsBackupPayload>;
  importDatabaseJson(payload: {
    hosts: Host[];
    experiences: Experience[];
  }): Promise<{ hosts: Host[]; experiences: Experience[] }>;
  resetToSeedData(): Promise<{ hosts: Host[]; experiences: Experience[] }>;
  replaceAllData(
    hosts: Host[],
    experiences: Experience[],
  ): Promise<{ hosts: Host[]; experiences: Experience[] }>;

  init(): Promise<{ status: RemoteStatus; error: string }>;
  getRemoteStatus(): { status: RemoteStatus; error: string };
  setAuthToken(token: string | null): void;
  publishLocalData(): Promise<{ hosts: Host[]; experiences: Experience[] }>;

  createReservation(nueva: NuevaReserva): Promise<{ reserva: ReservaPublica; libres: number }>;
  createInterest(nuevo: NuevoInteres): Promise<void>;
  listInterests(): Promise<Interes[]>;
  deleteInterest(id: string): Promise<void>;
  getReservation(code: string): Promise<ReservaPublica>;
  getMyReservationCodes(): string[];
  listReservations(): Promise<Reserva[]>;
  updateReservationStatus(
    code: string,
    estado: ReservaEstado,
    actorLabel?: string,
  ): Promise<Reserva>;
};
