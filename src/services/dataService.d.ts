import type { CmsBackupPayload, Experience, Host } from '../types/cms';

export declare const SEED_HOSTS: Host[];
export declare const SEED_EXPERIENCES: Experience[];

export declare const dataService: {
  getHosts(): Promise<Host[]>;
  getHostById(id: string): Promise<Host | null>;
  saveHost(hostPayload: Omit<Host, 'id'> & { id?: string }): Promise<Host>;
  deleteHost(hostId: string): Promise<{ hosts: Host[]; experiences: Experience[] }>;
  getExperiences(): Promise<Experience[]>;
  getExperienceById(id: string): Promise<Experience | null>;
  saveExperience(
    expPayload: Omit<Experience, 'id'> & { id?: string },
  ): Promise<Experience>;
  respondCollaborationInvite(
    expId: string,
    hostId: string,
    accept: boolean,
  ): Promise<Experience[]>;
  reserveExperienceSpots(expId: string, count: number): Promise<Experience[]>;
  duplicateExperience(expId: string): Promise<Experience>;
  deleteExperience(expId: string): Promise<Experience[]>;
  exportDatabaseJson(): Promise<CmsBackupPayload>;
  importDatabaseJson(payload: {
    hosts: Host[];
    experiences: Experience[];
  }): Promise<{ hosts: Host[]; experiences: Experience[] }>;
  resetToSeedData(): Promise<{ hosts: Host[]; experiences: Experience[] }>;
};
