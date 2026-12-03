/**
 * Almacenamiento de INVITÁ sobre Cloudflare D1 (SQLite).
 * Las tablas se crean solas la primera vez.
 */
import type { Experience, Host, Reserva } from '../src/types/cms';
import type { InvitaStore, StoredImage } from './invitaApi';

/* Tipos mínimos de D1 (evita depender de @cloudflare/workers-types). */
interface D1Result<T = Record<string, unknown>> {
  results: T[];
  meta: { changes?: number };
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
  exec(query: string): Promise<unknown>;
}

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS hosts (id TEXT PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS experiencias (id TEXT PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS imagenes (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data TEXT NOT NULL)',
  `CREATE TABLE IF NOT EXISTS reservas (
     codigo TEXT PRIMARY KEY,
     experiencia_id TEXT NOT NULL,
     estado TEXT NOT NULL,
     creada_en TEXT NOT NULL,
     data TEXT NOT NULL
   )`,
  'CREATE INDEX IF NOT EXISTS reservas_exp ON reservas (experiencia_id)',
  `CREATE TABLE IF NOT EXISTS cuentas (
     username TEXT PRIMARY KEY,
     host_id TEXT NOT NULL,
     label TEXT,
     salt TEXT,
     hash TEXT
   )`,
];

let schemaReady: Promise<void> | null = null;

function parseRows<T>(rows: Array<{ data: string }>): T[] {
  const out: T[] = [];
  for (const row of rows) {
    try {
      out.push(JSON.parse(row.data) as T);
    } catch {
      // fila dañada: se ignora
    }
  }
  return out;
}

export function createD1Store(db: D1Database | undefined): InvitaStore {
  return {
    configured: Boolean(db),

    async init() {
      if (!db) return;
      if (!schemaReady) {
        schemaReady = db
          .batch(SCHEMA.map((sql) => db.prepare(sql)))
          .then(() => undefined)
          .catch((err) => {
            schemaReady = null;
            throw err;
          });
      }
      await schemaReady;
    },

    async listHosts() {
      const res = await db!.prepare('SELECT data FROM hosts').all<{ data: string }>();
      return parseRows<Host>(res.results);
    },
    async putHost(host) {
      await db!
        .prepare('INSERT INTO hosts (id, data) VALUES (?1, ?2) ON CONFLICT(id) DO UPDATE SET data = excluded.data')
        .bind(host.id, JSON.stringify(host))
        .run();
    },
    async deleteHost(id) {
      await db!.prepare('DELETE FROM hosts WHERE id = ?1').bind(id).run();
    },

    async listExperiences() {
      const res = await db!.prepare('SELECT data FROM experiencias').all<{ data: string }>();
      return parseRows<Experience>(res.results);
    },
    async getExperience(id) {
      const row = await db!.prepare('SELECT data FROM experiencias WHERE id = ?1').bind(id).first<{ data: string }>();
      return row ? parseRows<Experience>([row])[0] || null : null;
    },
    async putExperience(exp) {
      await db!
        .prepare(
          'INSERT INTO experiencias (id, data) VALUES (?1, ?2) ON CONFLICT(id) DO UPDATE SET data = excluded.data',
        )
        .bind(exp.id, JSON.stringify(exp))
        .run();
    },
    async deleteExperience(id) {
      await db!.prepare('DELETE FROM experiencias WHERE id = ?1').bind(id).run();
    },

    async adjustCupos(id, delta) {
      // Una sola sentencia: dos reservas simultáneas no pueden vender el mismo cupo.
      const row = await db!
        .prepare(
          `UPDATE experiencias
             SET data = json_set(
               data,
               '$.cuposDisponibles',
               MIN(
                 CAST(json_extract(data, '$.cuposTotales') AS INTEGER),
                 CAST(json_extract(data, '$.cuposDisponibles') AS INTEGER) + ?1
               )
             )
           WHERE id = ?2
             AND CAST(json_extract(data, '$.cuposDisponibles') AS INTEGER) + ?1 >= 0
           RETURNING CAST(json_extract(data, '$.cuposDisponibles') AS INTEGER) AS cupos`,
        )
        .bind(delta, id)
        .first<{ cupos: number }>();
      return row ? Number(row.cupos) : null;
    },

    async replaceAll(hosts, experiences) {
      const stmts = [
        db!.prepare('DELETE FROM hosts'),
        db!.prepare('DELETE FROM experiencias'),
        ...hosts.map((h) =>
          db!.prepare('INSERT INTO hosts (id, data) VALUES (?1, ?2)').bind(h.id, JSON.stringify(h)),
        ),
        ...experiences.map((e) =>
          db!.prepare('INSERT INTO experiencias (id, data) VALUES (?1, ?2)').bind(e.id, JSON.stringify(e)),
        ),
      ];
      await db!.batch(stmts);
    },

    async putImage(id, image: StoredImage) {
      await db!
        .prepare('INSERT OR IGNORE INTO imagenes (id, mime, data) VALUES (?1, ?2, ?3)')
        .bind(id, image.mime, image.base64)
        .run();
    },
    async getImage(id) {
      const row = await db!
        .prepare('SELECT mime, data FROM imagenes WHERE id = ?1')
        .bind(id)
        .first<{ mime: string; data: string }>();
      return row ? { mime: row.mime, base64: row.data } : null;
    },

    async insertReserva(r) {
      await db!
        .prepare('INSERT INTO reservas (codigo, experiencia_id, estado, creada_en, data) VALUES (?1, ?2, ?3, ?4, ?5)')
        .bind(r.codigo, r.experienciaId, r.estado, r.creadaEn, JSON.stringify(r))
        .run();
    },
    async getReserva(codigo) {
      const row = await db!.prepare('SELECT data FROM reservas WHERE codigo = ?1').bind(codigo).first<{ data: string }>();
      return row ? parseRows<Reserva>([row])[0] || null : null;
    },
    async updateReserva(r) {
      await db!
        .prepare('UPDATE reservas SET estado = ?2, data = ?3 WHERE codigo = ?1')
        .bind(r.codigo, r.estado, JSON.stringify(r))
        .run();
    },
    async listAccounts() {
      const res = await db!
        .prepare('SELECT username, host_id, label, salt, hash FROM cuentas')
        .all<{ username: string; host_id: string; label: string | null; salt: string | null; hash: string | null }>();
      return res.results.map((r) => ({
        username: r.username,
        hostId: r.host_id,
        label: r.label || undefined,
        salt: r.salt || undefined,
        hash: r.hash || undefined,
      }));
    },
    async getAccount(username) {
      const r = await db!
        .prepare('SELECT username, host_id, label, salt, hash FROM cuentas WHERE username = ?1')
        .bind(username)
        .first<{ username: string; host_id: string; label: string | null; salt: string | null; hash: string | null }>();
      return r
        ? {
            username: r.username,
            hostId: r.host_id,
            label: r.label || undefined,
            salt: r.salt || undefined,
            hash: r.hash || undefined,
          }
        : null;
    },
    async putAccount(a) {
      await db!
        .prepare(
          `INSERT INTO cuentas (username, host_id, label, salt, hash) VALUES (?1, ?2, ?3, ?4, ?5)
           ON CONFLICT(username) DO UPDATE SET host_id = excluded.host_id, label = excluded.label,
             salt = excluded.salt, hash = excluded.hash`,
        )
        .bind(a.username, a.hostId, a.label ?? null, a.salt ?? null, a.hash ?? null)
        .run();
    },
    async deleteAccount(username) {
      await db!.prepare('DELETE FROM cuentas WHERE username = ?1').bind(username).run();
    },

    async listReservas() {
      const res = await db!
        .prepare('SELECT data FROM reservas ORDER BY creada_en DESC LIMIT 1000')
        .all<{ data: string }>();
      return parseRows<Reserva>(res.results);
    },
  };
}
