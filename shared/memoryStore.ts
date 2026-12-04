/**
 * Almacenamiento en memoria para el servidor de desarrollo (server.ts).
 * Se guarda en un archivo JSON para no perder datos al reiniciar.
 */
import type { Experience, Host, Interes, Reserva } from '../src/types/cms';
import type { StoredAccount } from './accounts';
import type { InvitaStore, StoredImage } from './invitaApi';

interface Snapshot {
  hosts: Record<string, Host>;
  experiencias: Record<string, Experience>;
  imagenes: Record<string, StoredImage>;
  reservas: Record<string, Reserva>;
  cuentas?: Record<string, StoredAccount>;
  intereses?: Record<string, Interes>;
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
    async insertReservaSiHayLugar(r, cuposTotales) {
      const ocupa = Math.max(1, Number(r.cuposOcupados) || r.personas);
      const usados = Object.values(data.reservas)
        .filter((x) => x.experienciaId === r.experienciaId && x.fecha === r.fecha && x.estado !== 'cancelada')
        .reduce((acc, x) => acc + (Number(x.cuposOcupados) || x.personas), 0);
      if (usados + ocupa > cuposTotales) return null;
      if (data.reservas[r.codigo]) throw new Error('Código duplicado');
      data.reservas[r.codigo] = clone(r);
      persist();
      return usados + ocupa;
    },
    async ocupacion(desde) {
      const out: Record<string, Record<string, number>> = {};
      for (const x of Object.values(data.reservas)) {
        if (x.estado === 'cancelada' || x.fecha < desde) continue;
        const m = (out[x.experienciaId] ||= {});
        m[x.fecha] = (m[x.fecha] || 0) + (Number(x.cuposOcupados) || x.personas);
      }
      return out;
    },
    async insertInteres(i) {
      data.intereses = { ...(data.intereses || {}), [i.id]: clone(i) };
      persist();
    },
    async listIntereses() {
      return clone(Object.values(data.intereses || {}));
    },
    async deleteInteres(id) {
      if (data.intereses) delete data.intereses[id];
      persist();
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
