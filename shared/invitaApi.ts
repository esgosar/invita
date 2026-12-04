/**
 * API de datos de INVITÁ (anfitriones, experiencias, imágenes y reservas).
 *
 * Usa sólo Request/Response estándar, así corre igual en Cloudflare Pages
 * Functions (con D1) y en el servidor Express de desarrollo (con memoria).
 *
 * Rutas:
 *   GET    /api/data                       → datos públicos
 *   POST   /api/data/bootstrap             → reemplaza todo (admin)
 *   PUT    /api/data/hosts/:id             → crea/edita anfitrión (admin)
 *   DELETE /api/data/hosts/:id             → elimina anfitrión (admin)
 *   PUT    /api/data/experiences/:id       → crea/edita experiencia (admin o anfitrión)
 *   DELETE /api/data/experiences/:id       → elimina experiencia (admin o anfitrión)
 *   GET    /api/img/:id                    → imagen
 *   POST   /api/reservas                   → nueva reserva (público, descuenta cupos)
 *   GET    /api/reservas/:codigo           → estado de una reserva (público, con el código)
 *   GET    /api/reservas                   → reservas del panel (admin: todas, anfitrión: las suyas)
 *   PATCH  /api/reservas/:codigo           → cambia estado (pagada / cancelada / pendiente_pago)
 */
import type {
  AuthSession,
  Experience,
  Interes,
  NuevoInteres,
  TipoReserva,
  Host,
  NuevaReserva,
  Reserva,
  ReservaEstado,
  ReservaPublica,
} from '../src/types/cms';
import { cuposQueOcupa, getFechasProximas, getTiposOfrecidos } from '../src/utils/cmsLogic';
import {
  type AccountStore,
  type EnvHostAccount,
  hashPassword,
  listAllAccounts,
  normalizeUsername,
} from './accounts';

export interface StoredImage {
  mime: string;
  base64: string;
}

export interface InvitaStore extends AccountStore {
  /** false cuando no hay base de datos configurada (p. ej. falta el binding D1). */
  readonly configured: boolean;
  init(): Promise<void>;
  listHosts(): Promise<Host[]>;
  putHost(host: Host): Promise<void>;
  deleteHost(id: string): Promise<void>;
  listExperiences(): Promise<Experience[]>;
  getExperience(id: string): Promise<Experience | null>;
  putExperience(exp: Experience): Promise<void>;
  deleteExperience(id: string): Promise<void>;
  /**
   * Guarda la reserva sólo si en esa fecha quedan lugares (de forma atómica:
   * dos reservas simultáneas no pueden quedarse con el mismo cupo).
   * Devuelve los cupos ocupados después de guardar, o null si no alcanzan.
   */
  insertReservaSiHayLugar(reserva: Reserva, cuposTotales: number): Promise<number | null>;
  /** Cupos ocupados (reservas no canceladas) por experiencia y fecha, desde `desde`. */
  ocupacion(desde: string): Promise<Record<string, Record<string, number>>>;
  insertInteres(interes: Interes): Promise<void>;
  listIntereses(): Promise<Interes[]>;
  deleteInteres(id: string): Promise<void>;
  replaceAll(hosts: Host[], experiences: Experience[]): Promise<void>;
  putImage(id: string, image: StoredImage): Promise<void>;
  getImage(id: string): Promise<StoredImage | null>;
  insertReserva(reserva: Reserva): Promise<void>;
  getReserva(codigo: string): Promise<Reserva | null>;
  updateReserva(reserva: Reserva): Promise<void>;
  listReservas(): Promise<Reserva[]>;
}

export interface ApiContext {
  store: InvitaStore;
  getSession: (request: Request) => Promise<AuthSession | null>;
  /** Cuentas definidas en la variable HOST_ACCOUNTS. */
  envAccounts?: EnvHostAccount[];
}

const MAX_IMAGE_BASE64 = 1_900_000;
const MAX_PERSONAS = 30;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError(400, 'Solicitud inválida.');
  }
}

function todayIso(): string {
  // Fecha de Guatemala (UTC-6), para que "hoy" no cambie a las 6 pm
  const d = new Date(Date.now() - 6 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

function newCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
  return `INV-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export function normalizeCode(raw: string): string {
  const clean = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = clean.startsWith('INV') ? clean.slice(3) : clean;
  if (body.length !== 8) return (raw || '').trim().toUpperCase();
  return `INV-${body.slice(0, 4)}-${body.slice(4)}`;
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Guarda una imagen "data:" aparte y devuelve su URL /api/img/:id. */
async function externalizeImage(store: InvitaStore, value: string | undefined): Promise<string> {
  const src = (value || '').trim();
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i.exec(src);
  if (!match) return src;
  const base64 = match[2].replace(/\s+/g, '');
  if (base64.length > MAX_IMAGE_BASE64) {
    throw new HttpError(413, 'Una de las imágenes es demasiado grande. Probá con una foto más liviana.');
  }
  const id = (await sha256Hex(base64)).slice(0, 40);
  if (!(await store.getImage(id))) {
    await store.putImage(id, { mime: match[1].toLowerCase(), base64 });
  }
  return `/api/img/${id}`;
}

async function prepareHost(store: InvitaStore, raw: Host, id: string): Promise<Host> {
  if (!raw || typeof raw !== 'object') throw new HttpError(400, 'Anfitrión inválido.');
  const nombre = String(raw.nombre || '').trim();
  if (!nombre) throw new HttpError(400, 'El anfitrión necesita un nombre.');
  return {
    ...raw,
    id,
    nombre,
    fotoUrl: await externalizeImage(store, raw.fotoUrl),
  };
}

function experienceImages(exp: Pick<Experience, 'imagenPrincipal' | 'galeriaImagenes'>): string[] {
  return [exp.imagenPrincipal, ...(exp.galeriaImagenes || [])]
    .map((u) => (u || '').trim())
    .filter(Boolean);
}

async function prepareExperience(
  store: InvitaStore,
  raw: Experience & { _cuposBase?: number },
  id: string,
  previous: Experience | null,
): Promise<Experience> {
  if (!raw || typeof raw !== 'object') throw new HttpError(400, 'Experiencia inválida.');
  const titulo = String(raw.titulo || '').trim();
  if (titulo.length < 2) throw new HttpError(400, 'La experiencia necesita un título.');

  const { _cuposBase, ...rest } = raw;
  const imagenPrincipal = await externalizeImage(store, rest.imagenPrincipal);
  const galeria: string[] = [];
  for (const u of Array.isArray(rest.galeriaImagenes) ? rest.galeriaImagenes : []) {
    const url = await externalizeImage(store, u);
    if (url && url !== imagenPrincipal && !galeria.includes(url)) galeria.push(url);
  }

  void _cuposBase;
  void previous;
  const totales = Math.max(1, Math.round(Number(rest.cuposTotales) || 1));
  // Los lugares libres se calculan por fecha a partir de las reservas
  const cupos = totales;
  const tiposReserva: Partial<Record<TipoReserva, number>> = {};
  for (const k of ['individual', 'privado', 'publico'] as TipoReserva[]) {
    const v = Math.round(Number(rest.tiposReserva?.[k]));
    if (v > 0 && (totales > 1 || k === 'individual')) tiposReserva[k] = v;
  }
  const { ocupacion: _ocupacion, ...sinOcupacion } = rest;
  void _ocupacion;

  const ofrecidos = getTiposOfrecidos({ tiposReserva, cuposTotales: totales, precioGTQ: rest.precioGTQ });
  return {
    ...sinOcupacion,
    id,
    titulo,
    tiposReserva: Object.keys(tiposReserva).length > 0 ? tiposReserva : undefined,
    precioGTQ: Math.min(...ofrecidos.map((o) => o.precio).filter((p) => p > 0), Number(rest.precioGTQ) || Infinity),
    oculta: Boolean(rest.oculta),
    imagenPrincipal,
    galeriaImagenes: galeria,
    cuposTotales: totales,
    cuposDisponibles: cupos,
    anfitrionesIds: Array.isArray(rest.anfitrionesIds) ? rest.anfitrionesIds : [],
    invitacionesPendientesIds: Array.isArray(rest.invitacionesPendientesIds)
      ? rest.invitacionesPendientesIds
      : [],
  };
}

function canEditExperience(session: AuthSession, exp: Experience | null, next: Experience): boolean {
  if (session.role === 'admin') return true;
  const hostId = session.hostId;
  if (!hostId) return false;
  if (!exp) return next.anfitrionesIds.includes(hostId);
  return (
    (exp.anfitrionesIds || []).includes(hostId) ||
    (exp.invitacionesPendientesIds || []).includes(hostId)
  );
}

function maskEmail(email: string): string {
  const [user, domain] = (email || '').split('@');
  if (!user || !domain) return '';
  return `${user.slice(0, 2)}${'•'.repeat(Math.max(2, user.length - 2))}@${domain}`;
}

export function toPublicReserva(r: Reserva): ReservaPublica {
  const apellido = (r.cliente?.apellido || '').trim();
  return {
    codigo: r.codigo,
    estado: r.estado,
    experienciaId: r.experienciaId,
    experienciaTitulo: r.experienciaTitulo,
    experienciaImagen: r.experienciaImagen,
    experienciaDestino: r.experienciaDestino,
    fecha: r.fecha,
    horario: r.horario,
    modalidad: r.modalidad,
    puntoSalida: r.puntoSalida,
    personas: r.personas,
    total: r.total,
    aPagar: r.aPagar,
    plan: r.plan,
    metodoPago: r.metodoPago,
    clienteNombre: `${(r.cliente?.nombre || '').trim()}${apellido ? ` ${apellido[0]}.` : ''}`,
    correoParcial: maskEmail(r.cliente?.correo || ''),
    creadaEn: r.creadaEn,
    actualizadaEn: r.actualizadaEn,
    historial: r.historial || [],
  };
}

function validateNuevaReserva(body: NuevaReserva): NuevaReserva {
  const personas = Math.round(Number(body?.personas));
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Solicitud inválida.');
  if (!String(body.experienciaId || '').trim()) throw new HttpError(400, 'Falta la experiencia.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(body.fecha || ''))) {
    throw new HttpError(400, 'La fecha de salida no es válida.');
  }
  if (!Number.isFinite(personas) || personas < 1 || personas > MAX_PERSONAS) {
    throw new HttpError(400, `Podés reservar entre 1 y ${MAX_PERSONAS} personas.`);
  }
  const c = body.cliente || ({} as NuevaReserva['cliente']);
  const nombre = String(c.nombre || '').trim().slice(0, 60);
  const apellido = String(c.apellido || '').trim().slice(0, 60);
  const correo = String(c.correo || '').trim().slice(0, 120);
  const telefono = String(c.telefono || '').trim().slice(0, 30);
  if (nombre.length < 2 || apellido.length < 2) throw new HttpError(400, 'Falta tu nombre.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new HttpError(400, 'Revisá tu correo.');
  if (telefono.replace(/\D/g, '').length < 8) throw new HttpError(400, 'Revisá tu teléfono.');
  const money = (n: unknown) => Math.max(0, Math.round(Number(n) || 0));
  return {
    experienciaId: String(body.experienciaId).trim(),
    tipo: ['individual', 'privado', 'publico'].includes(String(body.tipo))
      ? (body.tipo as TipoReserva)
      : undefined,
    fecha: body.fecha,
    horario: body.horario ? String(body.horario).slice(0, 20) : undefined,
    modalidad: String(body.modalidad || '').slice(0, 80),
    puntoSalida: String(body.puntoSalida || '').slice(0, 120),
    personas,
    precioUnitario: money(body.precioUnitario),
    total: money(body.total),
    aPagar: money(body.aPagar),
    plan: body.plan === 'anticipo' ? 'anticipo' : 'total',
    metodoPago: body.metodoPago === 'transferencia' ? 'transferencia' : 'tarjeta',
    cliente: { nombre, apellido, correo, telefono },
    nota: body.nota ? String(body.nota).slice(0, 500) : undefined,
  };
}

function hostCanSeeReserva(session: AuthSession, r: Reserva, exp: Experience | undefined): boolean {
  if (session.role === 'admin') return true;
  const hostId = session.hostId;
  if (!hostId) return false;
  return (r.anfitrionesIds || []).includes(hostId) || Boolean(exp?.anfitrionesIds?.includes(hostId));
}

async function requireSession(ctx: ApiContext, request: Request, role?: 'admin'): Promise<AuthSession> {
  const session = await ctx.getSession(request);
  if (!session) throw new HttpError(401, 'Iniciá sesión para continuar.');
  if (role && session.role !== role) throw new HttpError(403, 'Permisos insuficientes.');
  return session;
}

/** Atiende una ruta /api/data, /api/img o /api/reservas. Devuelve null si no le corresponde. */
export async function handleInvitaApi(request: Request, ctx: ApiContext): Promise<Response | null> {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean); // ["api", ...]
  if (parts[0] !== 'api' || !['data', 'img', 'reservas', 'cuentas', 'intereses'].includes(parts[1])) {
    return null;
  }
  const method = request.method.toUpperCase();
  const { store } = ctx;

  try {
    if (!store.configured) {
      return json(
        {
          configured: false,
          error:
            'La base de datos no está configurada. Agregá un binding D1 llamado DB en Cloudflare Pages.',
        },
        503,
      );
    }
    await store.init();

    /* ---------------- Datos públicos y edición ---------------- */
    if (parts[1] === 'data') {
      if (parts.length === 2 && method === 'GET') {
        const [hosts, all, ocupacion, session] = await Promise.all([
          store.listHosts(),
          store.listExperiences(),
          store.ocupacion(todayIso()),
          ctx.getSession(request).catch(() => null),
        ]);
        // Las experiencias ocultas sólo las ve el panel (con sesión)
        const experiences = all
          .filter((e) => session || !e.oculta)
          .map((e) => ({ ...e, ocupacion: ocupacion[e.id] || {} }));
        return json({
          configured: true,
          empty: hosts.length === 0 && all.length === 0,
          hosts,
          experiences,
        });
      }

      if (parts[2] === 'bootstrap' && method === 'POST') {
        await requireSession(ctx, request, 'admin');
        const body = await readJson<{ hosts?: Host[]; experiences?: Experience[] }>(request);
        if (!Array.isArray(body.hosts) || !Array.isArray(body.experiences)) {
          throw new HttpError(400, 'Faltan anfitriones o experiencias.');
        }
        const hosts: Host[] = [];
        for (const h of body.hosts) hosts.push(await prepareHost(store, h, String(h.id || '').trim()));
        const experiences: Experience[] = [];
        for (const e of body.experiences) {
          experiences.push(await prepareExperience(store, e, String(e.id || '').trim(), null));
        }
        if (hosts.some((h) => !h.id) || experiences.some((e) => !e.id)) {
          throw new HttpError(400, 'Todos los registros necesitan un id.');
        }
        await store.replaceAll(hosts, experiences);
        return json({ ok: true, hosts, experiences });
      }

      const id = decodeURIComponent(parts[3] || '').trim();
      if (parts[2] === 'hosts' && id) {
        await requireSession(ctx, request, 'admin');
        if (method === 'PUT') {
          const host = await prepareHost(store, await readJson<Host>(request), id);
          await store.putHost(host);
          return json({ host });
        }
        if (method === 'DELETE') {
          await store.deleteHost(id);
          // Quitar al anfitrión de las experiencias donde participaba
          const exps = await store.listExperiences();
          for (const e of exps) {
            if (e.anfitrionesIds?.includes(id) || e.invitacionesPendientesIds?.includes(id)) {
              await store.putExperience({
                ...e,
                anfitrionesIds: (e.anfitrionesIds || []).filter((x) => x !== id),
                invitacionesPendientesIds: (e.invitacionesPendientesIds || []).filter((x) => x !== id),
              });
            }
          }
          return json({ ok: true, experiences: await store.listExperiences() });
        }
      }

      if (parts[2] === 'experiences' && id) {
        const session = await requireSession(ctx, request);
        const previous = await store.getExperience(id);
        if (method === 'PUT') {
          const body = await readJson<Experience & { _cuposBase?: number }>(request);
          const exp = await prepareExperience(store, body, id, previous);
          if (!canEditExperience(session, previous, exp)) {
            throw new HttpError(403, 'No tenés permiso para editar esta experiencia.');
          }
          // Fotos originales: ninguna imagen puede estar en otra experiencia
          const mine = new Set(experienceImages(exp));
          const others = (await store.listExperiences()).filter((e) => e.id !== id);
          if (others.some((e) => experienceImages(e).some((u) => mine.has(u)))) {
            throw new HttpError(
              409,
              'Una de las fotos ya se usa en otra experiencia. Subí fotos originales.',
            );
          }
          await store.putExperience(exp);
          return json({ experience: exp });
        }
        if (method === 'DELETE') {
          if (previous && !canEditExperience(session, previous, previous)) {
            throw new HttpError(403, 'No tenés permiso para eliminar esta experiencia.');
          }
          await store.deleteExperience(id);
          return json({ ok: true });
        }
      }
      throw new HttpError(404, 'Ruta no encontrada.');
    }

    /* ---------------- Imágenes ---------------- */
    if (parts[1] === 'img' && method === 'GET' && parts[2]) {
      const img = await store.getImage(parts[2]);
      if (!img) return new Response('Not found', { status: 404 });
      const binary = atob(img.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Response(bytes, {
        headers: {
          'Content-Type': img.mime,
          // El id es el hash del contenido: la imagen nunca cambia
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    /* ---------------- Cuentas de anfitriones (sólo admin) ---------------- */
    if (parts[1] === 'cuentas') {
      await requireSession(ctx, request, 'admin');
      const env = ctx.envAccounts || [];
      const username = normalizeUsername(decodeURIComponent(parts[2] || ''));

      if (!username && method === 'GET') {
        return json({ accounts: await listAllAccounts(env, store) });
      }

      if (!username && method === 'POST') {
        const body = await readJson<{ username?: string; password?: string; hostId?: string }>(request);
        const user = normalizeUsername(body.username || '');
        const hostId = String(body.hostId || '').trim();
        const password = String(body.password || '');
        if (!/^[a-z0-9._-]{2,32}$/.test(user)) {
          throw new HttpError(400, 'El usuario debe tener de 2 a 32 letras, números, punto o guion.');
        }
        const hosts = await store.listHosts();
        const host = hosts.find((h) => h.id === hostId);
        if (!host) throw new HttpError(404, 'No encontramos ese anfitrión.');
        const isEnv = env.some((e) => normalizeUsername(e.username) === user);
        const existing = await store.getAccount(user);

        if (password) {
          if (isEnv) {
            throw new HttpError(
              409,
              'Ese usuario está definido en HOST_ACCOUNTS de Cloudflare: su clave se cambia ahí. Podés vincularlo sin escribir clave.',
            );
          }
          if (password.length < 6) throw new HttpError(400, 'La clave debe tener al menos 6 caracteres.');
          const { salt, hash } = await hashPassword(password);
          await store.putAccount({ username: user, hostId, label: host.nombre, salt, hash });
        } else {
          // Vincular una cuenta que ya existe, con su clave ya guardada
          if (!isEnv && !existing?.hash) {
            throw new HttpError(404, 'Ese usuario no existe. Escribí una clave para crearlo.');
          }
          await store.putAccount({
            username: user,
            hostId,
            label: existing?.hash ? host.nombre : existing?.label || host.nombre,
            salt: existing?.salt,
            hash: existing?.hash,
          });
        }
        return json({ accounts: await listAllAccounts(env, store) });
      }

      if (username && method === 'DELETE') {
        const isEnv = env.some((e) => normalizeUsername(e.username) === username);
        if (isEnv) {
          // No se puede borrar una cuenta de HOST_ACCOUNTS: se deja sin anfitrión
          await store.putAccount({ username, hostId: '' });
        } else {
          await store.deleteAccount(username);
        }
        return json({ accounts: await listAllAccounts(env, store) });
      }
      throw new HttpError(404, 'Ruta no encontrada.');
    }

    /* ---------------- Personas interesadas ---------------- */
    if (parts[1] === 'intereses') {
      const id = decodeURIComponent(parts[2] || '');
      if (!id && method === 'POST') {
        const body = await readJson<NuevoInteres>(request);
        const exp = await store.getExperience(String(body.experienciaId || ''));
        if (!exp || exp.oculta) throw new HttpError(404, 'Esta experiencia ya no está disponible.');
        const nombre = String(body.nombre || '').trim().slice(0, 80);
        const contacto = String(body.contacto || '').trim().slice(0, 120);
        if (nombre.length < 2) throw new HttpError(400, 'Escribí tu nombre.');
        if (contacto.replace(/\D/g, '').length < 8 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto)) {
          throw new HttpError(400, 'Dejá un WhatsApp o un correo para avisarte.');
        }
        const personas = Math.min(50, Math.max(1, Math.round(Number(body.personas) || 1)));
        const interes: Interes = {
          id: `int-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          experienciaId: exp.id,
          experienciaTitulo: exp.titulo,
          anfitrionesIds: exp.anfitrionesIds || [],
          nombre,
          contacto,
          personas,
          tipo: ['individual', 'privado', 'publico'].includes(String(body.tipo))
            ? (body.tipo as TipoReserva)
            : undefined,
          mensaje: body.mensaje ? String(body.mensaje).slice(0, 500) : undefined,
          creadaEn: nowIso(),
        };
        await store.insertInteres(interes);
        return json({ ok: true }, 201);
      }
      const session = await requireSession(ctx, request);
      const visible = (i: Interes, exps: Map<string, Experience>) =>
        session.role === 'admin' ||
        Boolean(session.hostId && (i.anfitrionesIds.includes(session.hostId) ||
          exps.get(i.experienciaId)?.anfitrionesIds?.includes(session.hostId)));
      const exps = new Map((await store.listExperiences()).map((e) => [e.id, e]));
      if (!id && method === 'GET') {
        const list = (await store.listIntereses())
          .filter((i) => visible(i, exps))
          .sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
        return json({ intereses: list });
      }
      if (id && method === 'DELETE') {
        const found = (await store.listIntereses()).find((i) => i.id === id);
        if (found && !visible(found, exps)) throw new HttpError(403, 'Permisos insuficientes.');
        await store.deleteInteres(id);
        return json({ ok: true });
      }
      throw new HttpError(404, 'Ruta no encontrada.');
    }

    /* ---------------- Reservas ---------------- */
    if (parts[1] === 'reservas') {
      const codigo = parts[2] ? normalizeCode(decodeURIComponent(parts[2])) : '';

      if (!codigo && method === 'POST') {
        const data = validateNuevaReserva(await readJson<NuevaReserva>(request));
        const exp = await store.getExperience(data.experienciaId);
        if (!exp || exp.oculta) throw new HttpError(404, 'Esta experiencia ya no está disponible.');
        if (!getFechasProximas(exp).includes(data.fecha)) {
          throw new HttpError(409, 'Esa fecha ya no está disponible. Elegí otra.');
        }
        const ofrecidos = getTiposOfrecidos(exp);
        const tipo: TipoReserva = data.tipo && ofrecidos.some((o) => o.tipo === data.tipo)
          ? data.tipo
          : ofrecidos[0].tipo;
        const totales = Math.max(1, Number(exp.cuposTotales) || 1);
        const personas = tipo === 'individual' ? 1 : data.personas;
        if (personas > totales) {
          throw new HttpError(400, `El máximo es ${totales} ${totales === 1 ? 'persona' : 'personas'}.`);
        }
        const ocupa = cuposQueOcupa(tipo, personas, totales);
        const ts = nowIso();
        const reserva: Reserva = {
          ...data,
          tipo,
          personas,
          cuposOcupados: ocupa,
          codigo: newCode(),
          estado: 'pendiente_pago',
          experienciaTitulo: exp.titulo,
          experienciaImagen: exp.imagenPrincipal,
          experienciaDestino: exp.lugar || exp.destino,
          anfitrionesIds: exp.anfitrionesIds || [],
          creadaEn: ts,
          actualizadaEn: ts,
          historial: [{ estado: 'pendiente_pago', fecha: ts }],
        };
        const ocupados = await store.insertReservaSiHayLugar(reserva, totales);
        if (ocupados === null) {
          const ocup = (await store.ocupacion(data.fecha))[exp.id]?.[data.fecha] || 0;
          const libres = Math.max(0, totales - ocup);
          throw new HttpError(
            409,
            tipo !== 'publico' && libres > 0
              ? 'Ya hay otras personas en esa fecha, así que no se puede reservar como grupo privado. Elegí otra fecha.'
              : libres > 1
                ? `Solo quedan ${libres} lugares en esa fecha.`
                : libres === 1
                  ? 'Solo queda 1 lugar en esa fecha.'
                  : 'Esa fecha ya no tiene lugares.',
          );
        }
        return json({ reserva: toPublicReserva(reserva), libres: Math.max(0, totales - ocupados) }, 201);
      }

      if (codigo && method === 'GET') {
        const r = await store.getReserva(codigo);
        if (!r) throw new HttpError(404, 'No encontramos una reserva con ese código.');
        return json({ reserva: toPublicReserva(r) });
      }

      if (!codigo && method === 'GET') {
        const session = await requireSession(ctx, request);
        const [reservas, exps] = await Promise.all([store.listReservas(), store.listExperiences()]);
        const byId = new Map(exps.map((e) => [e.id, e]));
        const visible = reservas
          .filter((r) => hostCanSeeReserva(session, r, byId.get(r.experienciaId)))
          .sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
        return json({ reservas: visible });
      }

      if (codigo && method === 'PATCH') {
        const session = await requireSession(ctx, request);
        const r = await store.getReserva(codigo);
        if (!r) throw new HttpError(404, 'No encontramos esa reserva.');
        const exp = await store.getExperience(r.experienciaId);
        if (!hostCanSeeReserva(session, r, exp || undefined)) {
          throw new HttpError(403, 'Esta reserva no es de tus experiencias.');
        }
        const body = await readJson<{ estado?: ReservaEstado }>(request);
        const next = body.estado;
        if (next !== 'pagada' && next !== 'cancelada' && next !== 'pendiente_pago') {
          throw new HttpError(400, 'Estado inválido.');
        }
        if (r.estado === next) return json({ reserva: r });
        if (r.estado === 'cancelada') {
          throw new HttpError(409, 'Esta reserva ya fue cancelada.');
        }
        const ts = nowIso();
        const updated: Reserva = {
          ...r,
          estado: next,
          actualizadaEn: ts,
          historial: [...(r.historial || []), { estado: next, fecha: ts, por: session.label }],
        };
        await store.updateReserva(updated);
        return json({ reserva: updated });
      }

      throw new HttpError(404, 'Ruta no encontrada.');
    }

    throw new HttpError(404, 'Ruta no encontrada.');
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error('invitaApi error', err);
    return json({ error: 'Ocurrió un error en el servidor. Intentá de nuevo.' }, 500);
  }
}
