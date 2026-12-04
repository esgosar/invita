import type {
  TipoReserva,
  DifficultyType,
  ElementType,
  Experience,
  Host,
  ImagePreset,
  SocialLinkItem,
  SocialPlatform,
} from '../types/cms';

export interface ElementMeta {
  id: ElementType;
  label: string;
  tagline: string;
  dotColor: string;
  accentBg: string;
  accentText: string;
}

export const ELEMENTS_META: Record<ElementType, ElementMeta> = {
  Fuego: {
    id: 'Fuego',
    label: 'Fuego',
    tagline: 'Volcanes, cumbres y fogatas',
    dotColor: '#EA580C',
    accentBg: '#FFF7ED',
    accentText: '#C2410C',
  },
  Agua: {
    id: 'Agua',
    label: 'Agua',
    tagline: 'Lagos, pozas, surf y ríos',
    dotColor: '#0284C7',
    accentBg: '#F0F9FF',
    accentText: '#0369A1',
  },
  Tierra: {
    id: 'Tierra',
    label: 'Tierra',
    tagline: 'Selva, cañones y bosque nuboso',
    dotColor: '#0F766E',
    accentBg: '#F0FDFA',
    accentText: '#115E59',
  },
  Aire: {
    id: 'Aire',
    label: 'Aire',
    tagline: 'Parapente, vuelos y miradores',
    dotColor: '#0369A1',
    accentBg: '#EFF6FF',
    accentText: '#1D4ED8',
  },
  Espíritu: {
    id: 'Espíritu',
    label: 'Espíritu',
    tagline: 'Cultura maya, cacao y conexión',
    dotColor: '#7C3AED',
    accentBg: '#F5F3FF',
    accentText: '#6D28D9',
  },
};

export const ELEMENT_ORDER: ElementType[] = [
  'Fuego',
  'Agua',
  'Tierra',
  'Aire',
  'Espíritu',
];

/** Devuelve todos los elementos de una experiencia (compatible con datos viejos). */
export function getExperienceElements(exp: Pick<Experience, 'elemento' | 'elementos'>): ElementType[] {
  const list = Array.isArray(exp.elementos)
    ? exp.elementos.filter((el): el is ElementType => ELEMENT_ORDER.includes(el))
    : [];
  if (list.length > 0) return Array.from(new Set(list));
  return exp.elemento ? [exp.elemento] : [];
}

export function experienceHasElement(
  exp: Pick<Experience, 'elemento' | 'elementos'>,
  element: string,
): boolean {
  return getExperienceElements(exp).includes(element as ElementType);
}

export const DIFFICULTY_LEVELS: Array<{ value: DifficultyType; hint: string }> = [
  { value: 'Principiante', hint: 'Apta para casi cualquier persona' },
  { value: 'Intermedio', hint: 'Requiere algo de condición física' },
  { value: 'Exigente', hint: 'Para gente con buena preparación' },
];

const LEGACY_DIFFICULTY_SCORE: Record<DifficultyType, number> = {
  Principiante: 20,
  Intermedio: 50,
  Exigente: 85,
};

/** Nivel de exigencia (0-100) de una experiencia, compatible con datos viejos. */
export function getExigenciaScore(exp: Pick<Experience, 'exigencia' | 'dificultad'>): number {
  if (typeof exp.exigencia === 'number' && Number.isFinite(exp.exigencia)) {
    return Math.min(100, Math.max(0, Math.round(exp.exigencia)));
  }
  return LEGACY_DIFFICULTY_SCORE[exp.dificultad] ?? 50;
}

export function difficultyFromScore(score: number): DifficultyType {
  if (score < 34) return 'Principiante';
  if (score < 67) return 'Intermedio';
  return 'Exigente';
}

/** Texto amigable del nivel para mostrar a clientes. */
export function describeExigencia(score: number): string {
  if (score < 15) return 'Muy tranquila';
  if (score < 34) return 'Tranquila';
  if (score < 50) return 'Moderada';
  if (score < 67) return 'Algo exigente';
  if (score < 85) return 'Exigente';
  return 'Muy exigente';
}

export function buildDurationLabel(
  lessThanDay: boolean,
  dias: number | undefined,
  horas: number | undefined,
): string {
  if (lessThanDay) {
    const h = Math.max(1, Math.round(Number(horas) || 1));
    return h === 1 ? '1 hora' : `${h} horas`;
  }
  const d = Math.max(1, Math.round(Number(dias) || 1));
  if (d === 1) return '1 día';
  const noches = d - 1;
  return `${d} días / ${noches} ${noches === 1 ? 'noche' : 'noches'}`;
}

/** Infiere días/horas desde un texto libre viejo ("2 días / 1 noche", "3 horas"). */
export function parseDurationText(text: string): { dias?: number; horas?: number } {
  const t = (text || '').toLowerCase();
  const d = t.match(/(\d+)\s*d[ií]a/);
  const h = t.match(/(\d+)\s*(h|hora)/);
  return {
    dias: d ? Number(d[1]) : undefined,
    horas: h ? Number(h[1]) : undefined,
  };
}

export function formatAgeRange(min?: number, max?: number): string {
  const lo = typeof min === 'number' && min > 0 ? min : undefined;
  const hi = typeof max === 'number' && max > 0 ? max : undefined;
  if (lo !== undefined && hi !== undefined) return `De ${lo} a ${hi} años`;
  if (lo !== undefined) return `Desde ${lo} años`;
  if (hi !== undefined) return `Hasta ${hi} años`;
  return 'Todas las edades';
}

export const LANGUAGE_OPTIONS = [
  'Español',
  'Inglés',
  'Kaqchikel',
  "K'iche'",
  'Tz\'utujil',
  "Q'eqchi'",
  'Mam',
  'Francés',
  'Alemán',
  'Italiano',
  'Portugués',
];

export const TIPOS_RESERVA: Array<{
  id: TipoReserva;
  label: string;
  corto: string;
  descripcion: string;
}> = [
  {
    id: 'publico',
    label: 'Grupo público',
    corto: 'Grupo público',
    descripcion: 'Cada persona reserva su lugar y comparte la experiencia con otras personas.',
  },
  {
    id: 'privado',
    label: 'Grupo privado',
    corto: 'Grupo privado',
    descripcion: 'Una sola reserva ocupa todos los cupos: sólo vas con tu grupo.',
  },
  {
    id: 'individual',
    label: 'Individual',
    corto: 'Individual',
    descripcion: 'Para una sola persona, de forma privada.',
  },
];

/** Tipos de reserva que ofrece la experiencia, con su precio (compatible con datos viejos). */
export function getTiposOfrecidos(
  exp: Pick<Experience, 'tiposReserva' | 'cuposTotales' | 'precioGTQ'>,
): Array<{ tipo: TipoReserva; precio: number }> {
  const out: Array<{ tipo: TipoReserva; precio: number }> = [];
  const t = exp.tiposReserva || {};
  const totales = Number(exp.cuposTotales) || 1;
  for (const { id } of TIPOS_RESERVA) {
    const precio = Number(t[id]);
    if (!(precio > 0)) continue;
    if (totales <= 1 && id !== 'individual') continue;
    out.push({ tipo: id, precio });
  }
  if (out.length === 0) {
    out.push({ tipo: totales <= 1 ? 'individual' : 'publico', precio: Number(exp.precioGTQ) || 0 });
  }
  return out;
}

/** Cupos que ocupa una reserva según su tipo. */
export function cuposQueOcupa(tipo: TipoReserva | undefined, personas: number, cuposTotales: number): number {
  return tipo === 'privado' || tipo === 'individual' ? Math.max(1, cuposTotales) : Math.max(1, personas);
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Fechas de la experiencia de hoy en adelante, ordenadas. */
export function getFechasProximas(
  exp: Pick<Experience, 'fechaSalida' | 'fechasRepeticion' | 'seRepite'>,
  desde: string = todayIso(),
): string[] {
  const all = [
    ...(exp.fechaSalida ? [exp.fechaSalida] : []),
    ...(exp.seRepite !== false && Array.isArray(exp.fechasRepeticion) ? exp.fechasRepeticion : []),
  ];
  return Array.from(new Set(all.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= desde))).sort();
}

/** Lugares libres en una fecha. */
export function getCuposLibres(
  exp: Pick<Experience, 'cuposTotales' | 'ocupacion'>,
  fecha: string,
): number {
  const total = Math.max(1, Number(exp.cuposTotales) || 1);
  return Math.max(0, total - (Number(exp.ocupacion?.[fecha]) || 0));
}

/** Próxima fecha con lugares (o la próxima fecha, aunque esté llena). */
export function getSiguienteFecha(
  exp: Pick<Experience, 'fechaSalida' | 'fechasRepeticion' | 'seRepite' | 'cuposTotales' | 'ocupacion'>,
): { fecha: string; libres: number } | null {
  const fechas = getFechasProximas(exp);
  if (fechas.length === 0) return null;
  const conLugar = fechas.find((f) => getCuposLibres(exp, f) > 0);
  const fecha = conLugar || fechas[0];
  return { fecha, libres: getCuposLibres(exp, fecha) };
}

/** Imágenes que ya usa otra experiencia (para evitar reutilizarlas). */
export function findReusedImages(
  images: string[],
  experiences: Experience[],
  currentId?: string,
): string[] {
  const used = new Set<string>();
  for (const exp of experiences) {
    if (currentId && exp.id === currentId) continue;
    if (exp.imagenPrincipal) used.add(exp.imagenPrincipal.trim());
    for (const u of exp.galeriaImagenes || []) used.add(u.trim());
  }
  return images.map((u) => u.trim()).filter((u) => u && used.has(u));
}

export const INVITA_IMAGE_PRESETS: ImagePreset[] = [
  { label: 'Volcán Acatenango', url: '/img/acatenango.webp', category: 'experience' },
  { label: 'Semuc Champey / Selva', url: '/img/momento3.webp', category: 'experience' },
  { label: 'Laguna / Mirador', url: '/img/chuiraxamolo1.jpeg', category: 'experience' },
  { label: 'El Paredón / Agua', url: '/img/momento4.webp', category: 'experience' },
  { label: 'Parapente en Atitlán', url: '/img/santamaria.webp', category: 'experience' },
  { label: 'Rostro Maya Amanecer', url: '/img/rostromaya4.webp', category: 'experience' },
  { label: 'Volcán de Fuego', url: '/img/fuego2.webp', category: 'experience' },
  { label: 'Lago de Atitlán', url: '/img/atitlan.webp', category: 'experience' },
  { label: 'San Pedro La Laguna', url: '/img/sanpedro.webp', category: 'experience' },
  { label: 'Cultura & Cocina', url: '/img/momento2.webp', category: 'experience' },
  { label: 'A La Torre GT (Logo)', url: '/img/alatorre-logo.png', category: 'host' },
  { label: 'Guía Jef', url: '/img/jef1.webp', category: 'host' },
  { label: 'Guía Natalia', url: '/img/natalia1.webp', category: 'host' },
  { label: 'Guía Pablo', url: '/img/pablo1.webp', category: 'host' },
  { label: 'Guía Rony', url: '/img/rony1.webp', category: 'host' },
];

export function formatGTQ(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Q ${safe.toLocaleString('es-GT')}`;
}

export function formatExplorers(count: number): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
  return `+${safe.toLocaleString('es-GT')}`;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return 'Por confirmar';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('es-GT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function normalizeSocialUrl(
  raw: string | undefined,
  platform: Exclude<SocialPlatform, 'whatsapp'>,
): string {
  const value = (raw ?? '').trim();
  if (!value) return '';

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (value.startsWith('@')) {
    const handle = value.slice(1).trim();
    if (!handle) return '';
    if (platform === 'instagram') return `https://instagram.com/${handle}`;
    if (platform === 'tiktok') return `https://tiktok.com/@${handle}`;
    if (platform === 'facebook') return `https://facebook.com/${handle}`;
    return `https://${handle}`;
  }

  if (value.includes('.')) {
    return `https://${value.replace(/^\/+/, '')}`;
  }

  if (platform === 'instagram') return `https://instagram.com/${value}`;
  if (platform === 'tiktok') return `https://tiktok.com/@${value}`;
  if (platform === 'facebook') return `https://facebook.com/${value}`;
  return `https://${value}`;
}

export function buildWhatsAppUrl(rawNumber: string | undefined): string {
  const digits = (rawNumber ?? '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  return `https://wa.me/${digits}`;
}

export function getHostSocialLinks(host: Host): SocialLinkItem[] {
  const links: SocialLinkItem[] = [];

  const ig = normalizeSocialUrl(host.instagramUrl, 'instagram');
  if (ig) links.push({ platform: 'instagram', label: 'Instagram', href: ig });

  const fb = normalizeSocialUrl(host.facebookUrl, 'facebook');
  if (fb) links.push({ platform: 'facebook', label: 'Facebook', href: fb });

  const tt = normalizeSocialUrl(host.tiktokUrl, 'tiktok');
  if (tt) links.push({ platform: 'tiktok', label: 'TikTok', href: tt });

  const wa = buildWhatsAppUrl(host.whatsappNumber);
  if (wa) links.push({ platform: 'whatsapp', label: 'WhatsApp', href: wa });

  const web = normalizeSocialUrl(host.websiteUrl, 'website');
  if (web) links.push({ platform: 'website', label: 'Sitio web', href: web });

  return links;
}

/**
 * Resolves the N:M relationship between an experience and its assigned hosts.
 * Agencies appear first, followed by individual guides, preserving deterministic order.
 */
export function resolveExperienceHosts(
  experience: Pick<Experience, 'anfitrionesIds'>,
  hosts: Host[],
): Host[] {
  const hostMap = new Map(hosts.map((h) => [h.id, h]));
  const resolved: Host[] = [];
  const seen = new Set<string>();

  for (const id of experience.anfitrionesIds || []) {
    if (seen.has(id)) continue;
    const found = hostMap.get(id);
    if (found) {
      seen.add(id);
      resolved.push(found);
    }
  }

  return resolved.sort((a, b) => {
    if (a.tipo === 'Agencia' && b.tipo !== 'Agencia') return -1;
    if (a.tipo !== 'Agencia' && b.tipo === 'Agencia') return 1;
    return 0;
  });
}

export function getHostAssignedExperiences(
  hostId: string,
  experiences: Experience[],
): Experience[] {
  return experiences.filter(
    (exp) => Array.isArray(exp.anfitrionesIds) && exp.anfitrionesIds.includes(hostId),
  );
}

export function canSafelyDeleteHost(
  hostId: string,
  experiences: Experience[],
): {
  hasActiveAssignments: boolean;
  assignedExperiences: Experience[];
  activeExperiences: Experience[];
} {
  const assignedExperiences = getHostAssignedExperiences(hostId, experiences);
  const activeExperiences = assignedExperiences.filter(
    (exp) => exp.cuposDisponibles > 0,
  );
  return {
    hasActiveAssignments: assignedExperiences.length > 0,
    assignedExperiences,
    activeExperiences,
  };
}

export function filterHosts(
  hosts: Host[],
  query: string,
  tipoFilter: string,
  insigniaFilter: string,
): Host[] {
  const normalizedQuery = query.trim().toLowerCase();
  return hosts.filter((host) => {
    if (tipoFilter && tipoFilter !== 'Todos' && host.tipo !== tipoFilter) {
      return false;
    }
    if (
      insigniaFilter &&
      insigniaFilter !== 'Todas' &&
      host.insignia !== insigniaFilter
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      host.nombre.toLowerCase().includes(normalizedQuery) ||
      host.especialidad.toLowerCase().includes(normalizedQuery) ||
      host.biografia.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function filterExperiences(
  experiences: Experience[],
  query: string,
  elementoFilter: string,
  destinoFilter: string,
  hostIdFilter: string,
): Experience[] {
  const normalizedQuery = query.trim().toLowerCase();
  return experiences.filter((exp) => {
    if (
      elementoFilter &&
      elementoFilter !== 'Todos' &&
      !experienceHasElement(exp, elementoFilter)
    ) {
      return false;
    }
    if (destinoFilter && destinoFilter !== 'Todos' && exp.destino !== destinoFilter) {
      return false;
    }
    if (
      hostIdFilter &&
      hostIdFilter !== 'Todos' &&
      !(exp.anfitrionesIds || []).includes(hostIdFilter)
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      exp.titulo.toLowerCase().includes(normalizedQuery) ||
      exp.destino.toLowerCase().includes(normalizedQuery) ||
      getExperienceElements(exp).some((el) => el.toLowerCase().includes(normalizedQuery)) ||
      exp.descripcion.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function getUniqueDestinations(experiences: Experience[]): string[] {
  const set = new Set<string>();
  for (const exp of experiences) {
    if (exp.destino?.trim()) set.add(exp.destino.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
}

export function validateHostInput(input: Partial<Host>): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.nombre || input.nombre.trim().length < 2) {
    errors.nombre = 'Ingresá un nombre de al menos 2 caracteres.';
  }
  if (!input.especialidad || input.especialidad.trim().length < 3) {
    errors.especialidad = 'Definí la especialidad principal del anfitrión.';
  }
  if (!input.biografia || input.biografia.trim().length < 10) {
    errors.biografia = 'Agregá una biografía breve (mínimo 10 caracteres).';
  }
  if (!input.fotoUrl || !input.fotoUrl.trim()) {
    errors.fotoUrl = 'Subí una foto o logo original.';
  }
  const rating = Number(input.rating);
  if (Number.isNaN(rating) || rating < 1 || rating > 5) {
    errors.rating = 'El rating debe estar entre 1.0 y 5.0.';
  }
  const explorers = Number(input.exploradoresAtendidos);
  if (Number.isNaN(explorers) || explorers < 0) {
    errors.exploradoresAtendidos = 'Los exploradores atendidos no pueden ser negativos.';
  }
  return errors;
}

export const DEFAULT_SERVICE_TIME_SLOTS: string[] = [
  '05:30 am',
  '06:00 am',
  '07:00 am',
  '08:00 am',
  '09:00 am',
  '10:00 am',
  '11:00 am',
  '12:00 pm',
  '01:00 pm',
  '02:00 pm',
  '03:00 pm',
  '04:00 pm',
  '05:00 pm',
  '06:00 pm',
  '07:00 pm',
];

export function isDurationLessThanOneDay(duracion: string): boolean {
  const normalized = (duracion ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!normalized) return false;
  if (/medio\s*dia/.test(normalized)) {
    return true;
  }
  if (/\b(dia|dias|noche|noches|semana|semanas)\b/.test(normalized)) {
    return false;
  }
  return /\b(min|mins|minuto|minutos|h|hr|hrs|hora|horas)\b|\d+\s*(h|hr|hrs|m|min)\b/.test(
    normalized,
  );
}

export function format24hTo12h(hhmm: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm ?? '').trim());
  if (!match) return '';
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) return '';
  const period = hour24 >= 12 ? 'pm' : 'am';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

export function parseTimeSlotMinutes(slot: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec((slot ?? '').trim());
  if (!match) return Number.MAX_SAFE_INTEGER;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3].toLowerCase();
  if (period === 'am') {
    if (hour === 12) hour = 0;
  } else if (hour !== 12) {
    hour += 12;
  }
  return hour * 60 + minute;
}

export function sortTimeSlots(slots: string[]): string[] {
  const unique = Array.from(
    new Set(
      slots
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter((s) => s.length > 0),
    ),
  );
  return unique.sort((a, b) => parseTimeSlotMinutes(a) - parseTimeSlotMinutes(b));
}

export function normalizeExperienceExtras(
  input: Pick<
    Partial<Experience>,
    | 'imagenPrincipal'
    | 'galeriaImagenes'
    | 'seRepite'
    | 'fechasRepeticion'
    | 'esMenorAUnDia'
    | 'horariosDisponibles'
  >,
): {
  galeriaImagenes: string[];
  seRepite: boolean;
  fechasRepeticion: string[];
  esMenorAUnDia: boolean;
  horariosDisponibles: string[];
} {
  const cover = (input.imagenPrincipal ?? '').trim();
  const galeriaImagenes = Array.from(
    new Set(
      (Array.isArray(input.galeriaImagenes) ? input.galeriaImagenes : [])
        .map((u) => (typeof u === 'string' ? u.trim() : ''))
        .filter((u) => u.length > 0 && u !== cover),
    ),
  );

  const seRepite = Boolean(input.seRepite);
  const fechasRepeticion = seRepite
    ? Array.from(
        new Set(
          (Array.isArray(input.fechasRepeticion) ? input.fechasRepeticion : [])
            .map((d) => (typeof d === 'string' ? d.trim() : ''))
            .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
        ),
      ).sort()
    : [];

  const esMenorAUnDia = Boolean(input.esMenorAUnDia);
  const horariosDisponibles = esMenorAUnDia
    ? sortTimeSlots(Array.isArray(input.horariosDisponibles) ? input.horariosDisponibles : [])
    : [];

  return {
    galeriaImagenes,
    seRepite,
    fechasRepeticion,
    esMenorAUnDia,
    horariosDisponibles,
  };
}

/**
 * Valida una experiencia. Los errores se devuelven en el mismo orden en que
 * aparecen los campos en el formulario, así el primero es "lo primero que falta".
 */
export function validateExperienceInput(
  input: Partial<Experience>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.titulo || input.titulo.trim().length < 4) {
    errors.titulo = 'Ponele un nombre a tu experiencia (mínimo 4 letras).';
  }
  if (Array.isArray(input.elementos) && input.elementos.length === 0) {
    errors.elementos = 'Elegí al menos un elemento.';
  }
  if (!input.destino || input.destino.trim().length < 2) {
    errors.destino = 'Contanos dónde será: buscalo o marcalo en el mapa.';
  }
  if (input.incluyeTransporte) {
    const puntos = Array.isArray(input.puntosSalida) ? input.puntosSalida : [];
    if (puntos.length === 0) {
      errors.puntosSalida = 'Agregá al menos un punto de salida del transporte.';
    } else if (puntos.some((p) => !p.hora)) {
      errors.puntosSalida = 'Indicá a qué hora sale de cada punto de salida.';
    }
  }
  if (!input.horaDestino) {
    errors.horaDestino = input.incluyeTransporte
      ? 'Indicá a qué hora llegan al lugar.'
      : 'Elegí a qué hora empieza.';
  }
  const precio = Number(input.precioGTQ);
  if (Number.isNaN(precio) || precio <= 0) {
    errors.precioGTQ = 'Indicá cuánto cobrarás (mayor a Q 0).';
  }
  if (!input.fechaSalida || !input.fechaSalida.trim()) {
    errors.fechaSalida = 'Marcá en el calendario qué días se vive.';
  }
  const totales = Number(input.cuposTotales);
  const disponibles = Number(input.cuposDisponibles);
  if (Number.isNaN(totales) || totales < 1) {
    errors.cuposTotales = 'Indicá cuántas personas pueden ir (mínimo 1).';
  }
  if (Number.isNaN(disponibles) || disponibles < 0 || disponibles > totales) {
    errors.cuposDisponibles = 'Los lugares libres deben estar entre 0 y el total.';
  }
  const edadMin = input.edadMin;
  const edadMax = input.edadMax;
  if (
    (typeof edadMin === 'number' && (edadMin < 0 || edadMin > 99)) ||
    (typeof edadMax === 'number' && (edadMax < 1 || edadMax > 120))
  ) {
    errors.edad = 'Revisá el rango de edad.';
  } else if (
    typeof edadMin === 'number' &&
    typeof edadMax === 'number' &&
    edadMax > 0 &&
    edadMin > edadMax
  ) {
    errors.edad = 'La edad mínima no puede ser mayor que la máxima.';
  }
  if (!input.duracion || !input.duracion.trim()) {
    errors.duracion = 'Indicá cuánto dura.';
  }
  if (
    input.esMenorAUnDia &&
    (!Array.isArray(input.horariosDisponibles) || input.horariosDisponibles.length === 0)
  ) {
    errors.horariosDisponibles = 'Elegí a qué hora empieza.';
  }
  if (
    input.seRepite &&
    (!Array.isArray(input.fechasRepeticion) || input.fechasRepeticion.length === 0)
  ) {
    errors.fechasRepeticion = 'Marcá en el calendario qué días se repite.';
  }
  if (!input.imagenPrincipal || !input.imagenPrincipal.trim()) {
    errors.imagenPrincipal = 'Subí una foto original para la portada.';
  }
  if (!input.descripcion || input.descripcion.trim().length < 15) {
    errors.descripcion = 'Contá cómo es la experiencia (mínimo 15 letras).';
  }
  if (!Array.isArray(input.anfitrionesIds) || input.anfitrionesIds.length === 0) {
    errors.anfitrionesIds = 'Elegí quién guía la experiencia.';
  }
  return errors;
}

export function buildDuplicateExperience(
  source: Experience,
  newId: string,
): Experience {
  return {
    ...source,
    id: newId,
    titulo: `${source.titulo} (copia)`,
    cuposDisponibles: source.cuposTotales,
    galeriaImagenes: source.galeriaImagenes ? [...source.galeriaImagenes] : undefined,
    fechasRepeticion: source.fechasRepeticion ? [...source.fechasRepeticion] : undefined,
    horariosDisponibles: source.horariosDisponibles
      ? [...source.horariosDisponibles]
      : undefined,
    incluye: [...source.incluye],
    anfitrionesIds: [...source.anfitrionesIds],
    invitacionesPendientesIds: [],
  };
}

export function normalizeCollaborationState(
  anfitrionesIds: string[] = [],
  invitacionesPendientesIds: string[] = [],
  lockedHostId?: string,
): { anfitrionesIds: string[]; invitacionesPendientesIds: string[] } {
  const uniqueConfirmed = Array.from(
    new Set(anfitrionesIds.filter((id) => typeof id === 'string' && id.trim().length > 0)),
  );
  const confirmed =
    lockedHostId && !uniqueConfirmed.includes(lockedHostId)
      ? [lockedHostId, ...uniqueConfirmed]
      : uniqueConfirmed;
  const confirmedSet = new Set(confirmed);
  const pending = Array.from(
    new Set(
      invitacionesPendientesIds.filter(
        (id) => typeof id === 'string' && id.trim().length > 0 && !confirmedSet.has(id),
      ),
    ),
  );
  return {
    anfitrionesIds: confirmed,
    invitacionesPendientesIds: pending,
  };
}

export function toggleHostCollaborationSelection(params: {
  hostId: string;
  anfitrionesIds: string[];
  invitacionesPendientesIds: string[];
  lockedHostId?: string;
}): { anfitrionesIds: string[]; invitacionesPendientesIds: string[] } {
  const { hostId, lockedHostId } = params;
  const current = normalizeCollaborationState(
    params.anfitrionesIds,
    params.invitacionesPendientesIds,
    lockedHostId,
  );

  if (lockedHostId && hostId === lockedHostId) {
    return current;
  }

  // Already confirmed -> remove collaborator
  if (current.anfitrionesIds.includes(hostId)) {
    return normalizeCollaborationState(
      current.anfitrionesIds.filter((id) => id !== hostId),
      current.invitacionesPendientesIds,
      lockedHostId,
    );
  }

  // Already invited -> cancel pending invitation
  if (current.invitacionesPendientesIds.includes(hostId)) {
    return normalizeCollaborationState(
      current.anfitrionesIds,
      current.invitacionesPendientesIds.filter((id) => id !== hostId),
      lockedHostId,
    );
  }

  // Admin creating from scratch with 0 confirmed hosts -> first selected becomes primary confirmed host
  if (!lockedHostId && current.anfitrionesIds.length === 0) {
    return normalizeCollaborationState(
      [hostId],
      current.invitacionesPendientesIds,
      lockedHostId,
    );
  }

  // Otherwise -> send collaboration invitation (never include directly)
  return normalizeCollaborationState(
    current.anfitrionesIds,
    [...current.invitacionesPendientesIds, hostId],
    lockedHostId,
  );
}

export function acceptCollaborationInvite(
  experience: Experience,
  hostId: string,
): Experience {
  const cleanId = hostId.trim();
  const nextConfirmed = Array.from(
    new Set([...(experience.anfitrionesIds || []), cleanId]),
  );
  const nextPending = (experience.invitacionesPendientesIds || []).filter(
    (id) => id !== cleanId,
  );
  return {
    ...experience,
    anfitrionesIds: nextConfirmed,
    invitacionesPendientesIds: nextPending,
  };
}

export function declineCollaborationInvite(
  experience: Experience,
  hostId: string,
): Experience {
  const cleanId = hostId.trim();
  return {
    ...experience,
    invitacionesPendientesIds: (experience.invitacionesPendientesIds || []).filter(
      (id) => id !== cleanId,
    ),
  };
}

export function getPendingInvitationsForHost(
  hostId: string,
  experiences: Experience[],
): Experience[] {
  return experiences.filter(
    (exp) =>
      Array.isArray(exp.invitacionesPendientesIds) &&
      exp.invitacionesPendientesIds.includes(hostId) &&
      !(exp.anfitrionesIds || []).includes(hostId),
  );
}

export function parseBackupJson(
  rawText: string,
):
  | { ok: true; data: { hosts: Host[]; experiences: Experience[] } }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'El archivo JSON no contiene un objeto válido.' };
    }
    if (!Array.isArray(parsed.hosts) || !Array.isArray(parsed.experiences)) {
      return {
        ok: false,
        error: 'El respaldo debe incluir los arreglos "hosts" y "experiences".',
      };
    }
    const validHosts = parsed.hosts.every(
      (h: unknown) =>
        typeof h === 'object' &&
        h !== null &&
        typeof (h as Host).id === 'string' &&
        typeof (h as Host).nombre === 'string',
    );
    const validExperiences = parsed.experiences.every(
      (e: unknown) =>
        typeof e === 'object' &&
        e !== null &&
        typeof (e as Experience).id === 'string' &&
        typeof (e as Experience).titulo === 'string' &&
        Array.isArray((e as Experience).anfitrionesIds),
    );
    if (!validHosts || !validExperiences) {
      return {
        ok: false,
        error: 'Algunos registros no cumplen con el esquema esperado de INVITÁ.',
      };
    }
    return {
      ok: true,
      data: {
        hosts: parsed.hosts as Host[],
        experiences: parsed.experiences as Experience[],
      },
    };
  } catch {
    return { ok: false, error: 'No se pudo leer el JSON. Verificá la sintaxis.' };
  }
}
