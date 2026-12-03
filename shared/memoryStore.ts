/**
 * Almacenamiento en memoria para el servidor de desarrollo (server.ts).
 * Se guarda en un archivo JSON para no perder datos al reiniciar.
 */
import type { Experience, Host, Reserva } from '../src/types/cms';
import type { StoredAccount } from './accounts';
import type { InvitaStore, StoredImage } from './invitaApi';

interface Snapshot {
  hosts: Record<string, Host>;
  experiencias: Record<string, Experience>;
  imagenes: Record<string, StoredImage>;
  reservas: Record<string, Reserva>;
  cuentas?: Record<string, StoredAccount>;
}

export function createMemoryStore(options: {
  load?: () => Snapshot | null;
  save?: (data: Snapshot) => void;
} = {}): InvitaStore {
  let data: Snapshot = options.load?.() || { hosts: {}, experiencias: {}, imagenes: {}, reservas: {} };
  const persist = () => options.save?.(data);
  const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

  return {
    configured: true,
    async init() {},
    async listHosts() {
      return clone(Object.values(data.hosts));
    },
    async putHost(host) {
      data.hosts[host.id] = clone(host);
      persist();
    },
    async deleteHost(id) {
      delete data.hosts[id];
      persist();
    },
    async listExperiences() {
      return clone(Object.values(data.experiencias));
    },
    async getExperience(id) {
      return data.experiencias[id] ? clone(data.experiencias[id]) : null;
    },
    async putExperience(exp) {
      data.experiencias[exp.id] = clone(exp);
      persist();
    },
    async deleteExperience(id) {
      delete data.experiencias[id];
      persist();
    },
    async adjustCupos(id, delta) {
      const exp = data.experiencias[id];
      if (!exp) return null;
      const next = Number(exp.cuposDisponibles) + delta;
      if (next < 0) return null;
      exp.cuposDisponibles = Math.min(Number(exp.cuposTotales), next);
      persist();
      return exp.cuposDisponibles;
    },
    async replaceAll(hosts, experiences) {
      data.hosts = Object.fromEntries(hosts.map((h) => [h.id, clone(h)]));
      data.experiencias = Object.fromEntries(experiences.map((e) => [e.id, clone(e)]));
      persist();
    },
    async putImage(id, image) {
      data.imagenes[id] = image;
      persist();
    },
    async getImage(id) {
      return data.imagenes[id] || null;
    },
    async insertReserva(r) {
      if (data.reservas[r.codigo]) throw new Error('Código duplicado');
      data.reservas[r.codigo] = clone(r);
      persist();
    },
    async getReserva(codigo) {
      return data.reservas[codigo] ? clone(data.reservas[codigo]) : null;
    },
    async updateReserva(r) {
      data.reservas[r.codigo] = clone(r);
      persist();
    },
    async listAccounts() {
      return clone(Object.values(data.cuentas || {}));
    },
    async getAccount(username) {
      return data.cuentas?.[username] ? clone(data.cuentas[username]) : null;
    },
    async putAccount(a) {
      data.cuentas = { ...(data.cuentas || {}), [a.username]: clone(a) };
      persist();
    },
    async deleteAccount(username) {
      if (data.cuentas) delete data.cuentas[username];
      persist();
    },
    async listReservas() {
      return clone(Object.values(data.reservas));
    },
  };
}
