/**
 * INVITÁ Data Service (dataService.js)
 *
 * Implementa persistencia inmediata en localStorage con interfaz 100% asíncrona (async/await),
 * preparada para migrar sin fricción a Cloudflare D1 (Workers API) o Supabase en producción.
 */

const STORAGE_KEYS = {
  HOSTS: 'invita_cms_hosts_v1',
  EXPERIENCES: 'invita_cms_experiences_v1',
  RESERVAS: 'invita_reservas_v1',
  MIS_RESERVAS: 'invita_mis_reservas_v1',
};

/* ------------------------------------------------------------------ */
/* Sincronización con el servidor (Cloudflare D1 / servidor de desarrollo) */
/* ------------------------------------------------------------------ */

/**
 * status:
 *  - 'unknown'  todavía no se consultó
 *  - 'online'   hay base de datos con datos: es la fuente de verdad
 *  - 'empty'    hay base de datos pero vacía (el admin debe publicar los datos)
 *  - 'local'    no hay base de datos configurada: todo queda en este navegador
 *  - 'error'    no se pudo contactar al servidor
 */
const remote = { status: 'unknown', token: null, error: '' };

async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && remote.token) headers.Authorization = `Bearer ${remote.token}`;
  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new Error('No hay conexión con el servidor. Revisá tu internet e intentá de nuevo.');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Error del servidor (${res.status}).`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function isOnline() {
  return remote.status === 'online';
}

function assertWritable() {
  if (remote.status === 'error') {
    throw new Error(
      'No hay conexión con el servidor, así que el cambio no se puede guardar. Recargá la página e intentá de nuevo.',
    );
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function newLocalCode() {
  let out = '';
  const bytes = new Uint8Array(8);
  (globalThis.crypto || window.crypto).getRandomValues(bytes);
  for (const b of bytes) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `INV-${out.slice(0, 4)}-${out.slice(4)}`;
}

export function normalizeReservationCode(raw) {
  const clean = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = clean.startsWith('INV') ? clean.slice(3) : clean;
  if (body.length !== 8) return String(raw || '').trim().toUpperCase();
  return `INV-${body.slice(0, 4)}-${body.slice(4)}`;
}

function maskEmail(email) {
  const [user, domain] = String(email || '').split('@');
  if (!user || !domain) return '';
  return `${user.slice(0, 2)}${'•'.repeat(Math.max(2, user.length - 2))}@${domain}`;
}

function toPublicReserva(r) {
  const apellido = String(r.cliente?.apellido || '').trim();
  const { cliente, nota, anfitrionesIds, precioUnitario, ...rest } = r;
  return {
    ...rest,
    clienteNombre: `${String(cliente?.nombre || '').trim()}${apellido ? ` ${apellido[0]}.` : ''}`,
    correoParcial: maskEmail(cliente?.correo || ''),
  };
}

function rememberReservationCode(code) {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.MIS_RESERVAS) || '[]');
    const next = [code, ...list.filter((c) => c !== code)].slice(0, 20);
    window.localStorage.setItem(STORAGE_KEYS.MIS_RESERVAS, JSON.stringify(next));
  } catch {
    // sin almacenamiento local disponible
  }
}

function readLocalReservas() {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.RESERVAS) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeLocalReservas(list) {
  writeCollection(STORAGE_KEYS.RESERVAS, list);
}

export const SEED_HOSTS = [
  {
    id: 'host-alatorre',
    tipo: 'Agencia',
    nombre: 'A La Torre GT',
    insignia: 'Pionero',
    especialidad: '+1,200 exploradores',
    fotoUrl: '/img/alatorre-logo.png',
    biografia:
      'Agencia guatemalteca pionera en logística de alta montaña, transporte seguro desde Ciudad de Guatemala y campamentos equipados frente al Fuego.',
    rating: 4.9,
    exploradoresAtendidos: 1240,
    estado: 'Activo',
    instagramUrl: 'https://instagram.com/alatorregt',
    facebookUrl: 'https://facebook.com/alatorregt',
    tiktokUrl: 'https://tiktok.com/@alatorregt',
    whatsappNumber: '+50255551234',
    websiteUrl: 'https://alatorregt.com',
  },
  {
    id: 'host-jef',
    tipo: 'Guía Individual',
    nombre: 'Jef',
    insignia: 'Élite',
    especialidad: 'Guía líder',
    fotoUrl: '/img/jef1.webp',
    biografia:
      'Más de 180 ascensos completados entre Acatenango, Tajumulco y Santa María. Certificado en primeros auxilios en zonas remotas y manejo de grupos.',
    rating: 4.9,
    exploradoresAtendidos: 680,
    estado: 'Activo',
    instagramUrl: 'https://instagram.com/jef_montana',
    tiktokUrl: 'https://tiktok.com/@jef_montana',
    whatsappNumber: '+50244445678',
  },
  {
    id: 'host-natalia',
    tipo: 'Guía Individual',
    nombre: 'Natalia',
    insignia: 'Verificado',
    especialidad: 'Ascensos nocturnos',
    fotoUrl: '/img/natalia1.webp',
    biografia:
      'Especialista en rutas al amanecer, ritmo inclusivo para quienes suben su primer volcán y coordinación de salidas grupales con buena vibra.',
    rating: 4.8,
    exploradoresAtendidos: 430,
    estado: 'Activo',
    instagramUrl: 'https://instagram.com/natalia.explora',
    facebookUrl: 'https://facebook.com/natalia.guia.gt',
    tiktokUrl: 'https://tiktok.com/@natalia.explora',
  },
  {
    id: 'host-pablo',
    tipo: 'Guía Individual',
    nombre: 'Pablo',
    insignia: 'Pionero',
    especialidad: 'Rutas ocultas',
    fotoUrl: '/img/pablo1.webp',
    biografia:
      'Explorador de Huehuetenango y la Sierra de los Cuchumatanes. Conecta comunidades locales con viajeros responsables.',
    rating: 4.9,
    exploradoresAtendidos: 510,
    estado: 'Activo',
    instagramUrl: 'https://instagram.com/pablo.cuchumatanes',
    whatsappNumber: '+50233338901',
  },
  {
    id: 'host-rony',
    tipo: 'Guía Individual',
    nombre: 'Rony',
    insignia: 'Verificado',
    especialidad: 'Bosque nuboso',
    fotoUrl: '/img/rony1.webp',
    biografia:
      'Guía local en Alta Verapaz apasionado por la biodiversidad, las cuevas de Lanquín y las rutas de agua turquesa fuera del circuito tradicional.',
    rating: 4.8,
    exploradoresAtendidos: 390,
    estado: 'Activo',
    instagramUrl: 'https://instagram.com/rony.verapaz',
    facebookUrl: 'https://facebook.com/rony.verapaz',
  },
];

export const SEED_EXPERIENCES = [
  {
    id: 'parapente',
    titulo: 'Parapente sobre el Lago de Atitlán',
    destino: 'Sololá',
    lugar: 'Santa Catarina Palopó',
    elemento: 'Aire',
    precioGTQ: 1100,
    fechaSalida: '2026-12-20',
    duracion: '25 min de vuelo',
    cuposTotales: 6,
    cuposDisponibles: 2,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/santamaria.webp',
    esMenorAUnDia: true,
    horariosDisponibles: ['07:00 am', '09:00 am', '11:00 am', '03:00 pm'],
    descripcion:
      'Despegás desde un mirador sobre Santa Catarina Palopó y volás en tándem con un piloto certificado sobre el Lago de Atitlán, con los volcanes Tolimán, Atitlán y San Pedro de fondo.',
    incluye: [
      'Piloto certificado y equipo completo',
      'Seguro de vuelo',
      'Traslado al despegue',
      'Fotos y video',
    ],
    anfitrionesIds: ['host-alatorre', 'host-jef'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.9,
    resenas: 128,
  },
  {
    id: 'avioneta',
    titulo: 'Vuelo panorámico entre volcanes',
    destino: 'Ciudad de Guatemala',
    lugar: 'Aeropuerto La Aurora',
    elemento: 'Aire',
    precioGTQ: 1850,
    fechaSalida: '2026-12-22',
    duracion: '45 min',
    cuposTotales: 3,
    cuposDisponibles: 2,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/momento1.webp',
    esMenorAUnDia: true,
    horariosDisponibles: ['07:00 am', '09:30 am', '02:30 pm'],
    descripcion:
      'Despegás desde La Aurora en una avioneta de 4 plazas y sobrevolás los volcanes de Agua, Fuego, Acatenango y Pacaya. Cada pasajero tiene su propia ventana.',
    incluye: [
      'Vuelo privado panorámico',
      'Audífonos con micrófono',
      'Seguro de pasajero',
    ],
    anfitrionesIds: ['host-alatorre'],
    destacada: true,
    idealParaGrupo: false,
    rating: 5.0,
    resenas: 64,
  },
  {
    id: 'acatenango',
    titulo: 'Volcán Acatenango: atardecer, amanecer o camping',
    destino: 'Chimaltenango',
    lugar: 'Sale de Ciudad de Guatemala',
    elemento: 'Fuego',
    precioGTQ: 150,
    fechaSalida: '2026-12-12',
    duracion: '1 a 2 días',
    cuposTotales: 14,
    cuposDisponibles: 3,
    dificultad: 'Exigente',
    imagenPrincipal: '/img/acatenango.webp',
    descripcion:
      'El Volcán Acatenango (3,976 m) es el mejor mirador del Volcán de Fuego. Subís acompañado por guías locales, dormís en la montaña si elegís camping y ves las erupciones de frente.',
    incluye: [
      'Transporte de ida y vuelta',
      'Guía bilingüe durante toda la ruta',
      'Recogida en el punto elegido',
      'Snacks',
    ],
    anfitrionesIds: ['host-alatorre', 'host-jef', 'host-natalia'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.9,
    resenas: 812,
  },
  {
    id: 'tikal',
    titulo: 'Tikal, Flores, Cráter Azul y Río Dulce',
    destino: 'Petén',
    lugar: 'Flores, Petén',
    elemento: 'Espíritu',
    precioGTQ: 1450,
    fechaSalida: '2026-12-27',
    duracion: '4 días · 3 noches',
    cuposTotales: 12,
    cuposDisponibles: 3,
    dificultad: 'Intermedio',
    imagenPrincipal: '/img/momento6.webp',
    descripcion:
      'Salimos de noche desde Ciudad de Guatemala y despertamos en Petén para recorrer Tikal, Isla de Flores, Cráter Azul y Río Dulce.',
    incluye: [
      'Bus en todos los traslados',
      'Entrada a Tikal',
      'Una noche de hospedaje en Flores',
      'Fotografías de la experiencia',
    ],
    anfitrionesIds: ['host-alatorre', 'host-pablo'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.9,
    resenas: 188,
  },
  {
    id: 'semuc',
    titulo: 'Ruta oculta a Semuc Champey',
    destino: 'Alta Verapaz',
    lugar: 'Lanquín, Alta Verapaz',
    elemento: 'Tierra',
    precioGTQ: 780,
    fechaSalida: '2026-12-19',
    duracion: '3 días · 2 noches',
    cuposTotales: 12,
    cuposDisponibles: 4,
    dificultad: 'Intermedio',
    imagenPrincipal: '/img/momento3.webp',
    descripcion:
      'Pozas de agua turquesa escalonadas sobre piedra caliza, mirador El Narigón, cueva K’an Ba con velas y tubing por el río Cahabón.',
    incluye: [
      'Transporte ida y vuelta',
      '2 noches de hospedaje',
      'Entrada a Semuc y a la cueva',
      'Guía local',
    ],
    anfitrionesIds: ['host-alatorre', 'host-rony', 'host-pablo'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.7,
    resenas: 96,
  },
  {
    id: 'antigua',
    titulo: 'Antigua viva: cocina y cultura',
    destino: 'Sacatepéquez',
    lugar: 'Antigua Guatemala',
    elemento: 'Espíritu',
    precioGTQ: 280,
    fechaSalida: '2026-12-21',
    duracion: '5 horas',
    cuposTotales: 10,
    cuposDisponibles: 4,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/momento2.webp',
    esMenorAUnDia: true,
    horariosDisponibles: ['09:00 am', '10:00 am', '02:00 pm'],
    descripcion:
      'Recorrido a pie por Antigua Guatemala con cocinera local: mercado, recetas tradicionales, clase de cocina y atardecer en el Cerro de la Cruz.',
    incluye: [
      'Guía local',
      'Ingredientes y clase de cocina',
      'Almuerzo tradicional',
      'Recetario digital',
    ],
    anfitrionesIds: ['host-natalia'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.9,
    resenas: 241,
  },
  {
    id: 'boatparty',
    titulo: 'Boat party al atardecer en Atitlán',
    destino: 'Sololá',
    lugar: 'Panajachel',
    elemento: 'Agua',
    precioGTQ: 375,
    fechaSalida: '2026-12-14',
    duracion: '4 horas',
    cuposTotales: 20,
    cuposDisponibles: 5,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/momento4.webp',
    esMenorAUnDia: true,
    horariosDisponibles: ['03:00 pm', '04:00 pm'],
    descripcion:
      'Lancha privada con música, DJ y la mara recorriendo el Lago de Atitlán al atardecer con parada para nadar en Santa Cruz.',
    incluye: [
      'Lancha y capitán',
      'DJ y sonido',
      'Chalecos salvavidas certificados',
      'Hielo y vasos',
    ],
    anfitrionesIds: ['host-natalia', 'host-jef'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.8,
    resenas: 203,
  },
  {
    id: 'kayak',
    titulo: 'Kayak al amanecer en San Pedro',
    destino: 'Sololá',
    lugar: 'San Pedro La Laguna',
    elemento: 'Agua',
    precioGTQ: 220,
    fechaSalida: '2026-12-15',
    duracion: '3 horas',
    cuposTotales: 10,
    cuposDisponibles: 7,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/sanpedro.webp',
    esMenorAUnDia: true,
    horariosDisponibles: ['05:30 am', '06:30 am', '04:00 pm'],
    descripcion:
      'Remás en silencio por el Lago de Atitlán cuando el agua está quieta como un espejo hasta el pie del Rostro Maya.',
    incluye: [
      'Kayak y remo',
      'Chaleco salvavidas certificado',
      'Guía local',
      'Café y pan dulce',
    ],
    anfitrionesIds: ['host-pablo'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.9,
    resenas: 157,
  },
  {
    id: 'pacaya',
    titulo: 'Volcán de Pacaya: campos de lava y malvaviscos',
    destino: 'Escuintla',
    lugar: 'San Vicente Pacaya',
    elemento: 'Fuego',
    precioGTQ: 150,
    fechaSalida: '2026-12-13',
    duracion: '1 día',
    cuposTotales: 16,
    cuposDisponibles: 9,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/momento7.webp',
    descripcion:
      'Subida accesible entre arena volcánica y campos de lava petrificada hasta la meseta del cráter Mackenney para asar malvaviscos.',
    incluye: [
      'Transporte de ida y vuelta',
      'Guía bilingüe',
      'Recogida en el punto elegido',
      'Snacks y malvaviscos',
    ],
    anfitrionesIds: ['host-alatorre', 'host-jef'],
    destacada: true,
    idealParaGrupo: true,
    rating: 4.8,
    resenas: 342,
  },
  {
    id: 'exp-laguna-brava',
    titulo: 'Laguna Brava y Cenotes de Candelaria',
    destino: 'Huehuetenango',
    lugar: 'Nentón, Huehuetenango',
    elemento: 'Agua',
    precioGTQ: 890,
    fechaSalida: '2026-12-26',
    duracion: '2 días / 1 noche',
    cuposTotales: 10,
    cuposDisponibles: 6,
    dificultad: 'Intermedio',
    imagenPrincipal: '/img/chuiraxamolo1.jpeg',
    descripcion:
      'Aguas cristalinas rodeadas de montañas en Nentón. Navegamos en lancha comunitaria hacia las cascadas y acampamos cerca de los cenotes.',
    incluye: [
      'Lancha comunitaria y chalecos certificados',
      'Acceso a los Cenotes de Candelaria',
      'Área de camping y fogata nocturna',
      'Guías expertos de la sierra',
    ],
    anfitrionesIds: ['host-pablo', 'host-rony'],
    destacada: false,
    idealParaGrupo: true,
    rating: 4.9,
    resenas: 84,
  },
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function generateId(prefix) {
  const randomPart = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`;
}

function readCollection(key, fallbackSeed) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return clone(fallbackSeed);
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallbackSeed));
      return clone(fallbackSeed);
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : clone(fallbackSeed);
  } catch {
    return clone(fallbackSeed);
  }
}

function writeCollection(key, data) {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(key, JSON.stringify(data));
  }
}

/**
 * Simula una pequeña latencia opcional para mantener contratos async reales
 * (en Cloudflare D1 o Supabase estas llamadas serán fetch / SDK queries).
 */
async function resolveAsync(value) {
  return Promise.resolve(clone(value));
}

export const dataService = {
  // ---------------- ANFITRIONES ----------------
  async getHosts() {
    const hosts = readCollection(STORAGE_KEYS.HOSTS, SEED_HOSTS);
    return resolveAsync(hosts);
  },

  async getHostById(id) {
    const hosts = await this.getHosts();
    return hosts.find((h) => h.id === id) || null;
  },

  async saveHost(hostPayload) {
    const hosts = await this.getHosts();
    const isEdit = Boolean(hostPayload.id && hosts.some((h) => h.id === hostPayload.id));
    const saved = {
      ...hostPayload,
      id: isEdit ? hostPayload.id : generateId('host'),
      rating: Number(hostPayload.rating),
      exploradoresAtendidos: Number(hostPayload.exploradoresAtendidos),
    };

    assertWritable();
    let finalHost = saved;
    if (isOnline()) {
      const data = await api(`/api/data/hosts/${encodeURIComponent(saved.id)}`, {
        method: 'PUT',
        body: saved,
        auth: true,
      });
      finalHost = data.host;
    }

    const nextHosts = isEdit
      ? hosts.map((h) => (h.id === finalHost.id ? finalHost : h))
      : [finalHost, ...hosts];

    writeCollection(STORAGE_KEYS.HOSTS, nextHosts);
    return resolveAsync(finalHost);
  },

  async deleteHost(hostId) {
    const hosts = await this.getHosts();
    const experiences = await this.getExperiences();

    assertWritable();
    if (isOnline()) {
      await api(`/api/data/hosts/${encodeURIComponent(hostId)}`, { method: 'DELETE', auth: true });
    }
    const nextHosts = hosts.filter((h) => h.id !== hostId);
    // Limpieza automática de referencias N:M e invitaciones en experiencias existentes
    const nextExperiences = experiences.map((exp) => ({
      ...exp,
      anfitrionesIds: (exp.anfitrionesIds || []).filter((id) => id !== hostId),
      invitacionesPendientesIds: (exp.invitacionesPendientesIds || []).filter(
        (id) => id !== hostId,
      ),
    }));

    writeCollection(STORAGE_KEYS.HOSTS, nextHosts);
    writeCollection(STORAGE_KEYS.EXPERIENCES, nextExperiences);
    return resolveAsync({ hosts: nextHosts, experiences: nextExperiences });
  },

  // ---------------- EXPERIENCIAS ----------------
  async getExperiences() {
    const experiences = readCollection(STORAGE_KEYS.EXPERIENCES, SEED_EXPERIENCES);
    return resolveAsync(experiences);
  },

  async getExperienceById(id) {
    const experiences = await this.getExperiences();
    return experiences.find((e) => e.id === id) || null;
  },

  async saveExperience(expPayload) {
    const experiences = await this.getExperiences();
    const isEdit = Boolean(
      expPayload.id && experiences.some((e) => e.id === expPayload.id),
    );
    const confirmed = Array.from(
      new Set(Array.isArray(expPayload.anfitrionesIds) ? expPayload.anfitrionesIds : []),
    );
    const confirmedSet = new Set(confirmed);
    const pending = Array.from(
      new Set(
        Array.isArray(expPayload.invitacionesPendientesIds)
          ? expPayload.invitacionesPendientesIds.filter((id) => !confirmedSet.has(id))
          : [],
      ),
    );
    const cover = String(expPayload.imagenPrincipal || '').trim();
    const galeriaImagenes = Array.from(
      new Set(
        (Array.isArray(expPayload.galeriaImagenes) ? expPayload.galeriaImagenes : [])
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter((u) => u.length > 0 && u !== cover),
      ),
    );
    const seRepite = Boolean(expPayload.seRepite);
    const fechasRepeticion = seRepite
      ? Array.from(
          new Set(
            (Array.isArray(expPayload.fechasRepeticion) ? expPayload.fechasRepeticion : [])
              .map((d) => (typeof d === 'string' ? d.trim() : ''))
              .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
          ),
        ).sort()
      : [];
    const esMenorAUnDia = Boolean(expPayload.esMenorAUnDia);
    const horariosDisponibles = esMenorAUnDia
      ? Array.from(
          new Set(
            (Array.isArray(expPayload.horariosDisponibles)
              ? expPayload.horariosDisponibles
              : []
            )
              .map((h) => (typeof h === 'string' ? h.trim() : ''))
              .filter((h) => h.length > 0),
          ),
        )
      : [];

    const { _cuposBase, ...payloadRest } = expPayload;
    const saved = {
      ...payloadRest,
      id: isEdit ? expPayload.id : generateId('exp'),
      precioGTQ: Number(expPayload.precioGTQ),
      cuposTotales: Number(expPayload.cuposTotales),
      cuposDisponibles: Number(expPayload.cuposDisponibles),
      imagenPrincipal: cover,
      galeriaImagenes,
      seRepite,
      fechasRepeticion,
      esMenorAUnDia,
      horariosDisponibles,
      incluye: Array.isArray(expPayload.incluye) ? expPayload.incluye : [],
      anfitrionesIds: confirmed,
      invitacionesPendientesIds: pending,
    };

    assertWritable();
    let finalExp = saved;
    if (isOnline()) {
      const data = await api(`/api/data/experiences/${encodeURIComponent(saved.id)}`, {
        method: 'PUT',
        body: isEdit && typeof _cuposBase === 'number' ? { ...saved, _cuposBase } : saved,
        auth: true,
      });
      finalExp = data.experience;
    }

    const nextExperiences = isEdit
      ? experiences.map((e) => (e.id === finalExp.id ? finalExp : e))
      : [finalExp, ...experiences];

    writeCollection(STORAGE_KEYS.EXPERIENCES, nextExperiences);
    return resolveAsync(finalExp);
  },

  async respondCollaborationInvite(expId, hostId, accept) {
    assertWritable();
    const experiences = await this.getExperiences();
    let changed = null;
    const nextExperiences = experiences.map((exp) => {
      if (exp.id !== expId) return exp;
      const pending = (exp.invitacionesPendientesIds || []).filter((id) => id !== hostId);
      const confirmed = accept
        ? Array.from(new Set([...(exp.anfitrionesIds || []), hostId]))
        : exp.anfitrionesIds || [];
      changed = {
        ...exp,
        anfitrionesIds: confirmed,
        invitacionesPendientesIds: pending,
      };
      return changed;
    });
    if (changed && isOnline()) {
      const data = await api(`/api/data/experiences/${encodeURIComponent(expId)}`, {
        method: 'PUT',
        body: { ...changed, _cuposBase: changed.cuposDisponibles },
        auth: true,
      });
      const idx = nextExperiences.findIndex((e) => e.id === expId);
      if (idx >= 0) nextExperiences[idx] = data.experience;
    }
    writeCollection(STORAGE_KEYS.EXPERIENCES, nextExperiences);
    return resolveAsync(nextExperiences);
  },

  /**
   * Copia de una experiencia para usar como punto de partida en el editor.
   * No se guarda sola y no trae fotos: cada experiencia lleva fotos originales.
   */
  async buildDuplicateDraft(expId) {
    const experiences = await this.getExperiences();
    const source = experiences.find((e) => e.id === expId);
    if (!source) {
      throw new Error('Experiencia no encontrada para duplicar.');
    }
    const { id: _omit, ...rest } = clone(source);
    return {
      ...rest,
      titulo: `${source.titulo} (Nueva salida)`,
      cuposDisponibles: source.cuposTotales,
      imagenPrincipal: '',
      galeriaImagenes: [],
      invitacionesPendientesIds: [],
    };
  },

  async deleteExperience(expId) {
    assertWritable();
    if (isOnline()) {
      await api(`/api/data/experiences/${encodeURIComponent(expId)}`, { method: 'DELETE', auth: true });
    }
    const experiences = await this.getExperiences();
    const nextExperiences = experiences.filter((e) => e.id !== expId);
    writeCollection(STORAGE_KEYS.EXPERIENCES, nextExperiences);
    return resolveAsync(nextExperiences);
  },

  // ---------------- RESPALDO Y MIGRACIÓN JSON ----------------
  async exportDatabaseJson() {
    const [hosts, experiences] = await Promise.all([
      this.getHosts(),
      this.getExperiences(),
    ]);
    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      platform: 'INVITÁ Guatemala',
      hosts,
      experiences,
    };
  },

  async importDatabaseJson(payload) {
    return this.replaceAllData(payload.hosts, payload.experiences);
  },

  async resetToSeedData() {
    return this.replaceAllData(clone(SEED_HOSTS), clone(SEED_EXPERIENCES));
  },

  /** Reemplaza todos los datos (en el servidor si está en línea, sólo el admin). */
  async replaceAllData(hosts, experiences) {
    assertWritable();
    let finalHosts = hosts;
    let finalExperiences = experiences;
    if (isOnline() || remote.status === 'empty') {
      const data = await api('/api/data/bootstrap', {
        method: 'POST',
        body: { hosts, experiences },
        auth: true,
      });
      finalHosts = data.hosts;
      finalExperiences = data.experiences;
      remote.status = 'online';
    }
    writeCollection(STORAGE_KEYS.HOSTS, finalHosts);
    writeCollection(STORAGE_KEYS.EXPERIENCES, finalExperiences);
    return resolveAsync({ hosts: finalHosts, experiences: finalExperiences });
  },

  // ---------------- SERVIDOR ----------------
  /** Consulta el servidor y, si tiene datos, los usa como fuente de verdad. */
  async init() {
    try {
      const data = await api('/api/data');
      if (data.empty) {
        remote.status = 'empty';
      } else {
        remote.status = 'online';
        writeCollection(STORAGE_KEYS.HOSTS, data.hosts || []);
        writeCollection(STORAGE_KEYS.EXPERIENCES, data.experiences || []);
      }
      remote.error = '';
    } catch (err) {
      if (err && err.status === 503 && err.data && err.data.configured === false) {
        remote.status = 'local';
        remote.error = '';
      } else if (err && err.status === 404) {
        // Hosting sin funciones de servidor (p. ej. vista previa estática)
        remote.status = 'local';
        remote.error = '';
      } else {
        remote.status = 'error';
        remote.error = err instanceof Error ? err.message : String(err);
      }
    }
    return this.getRemoteStatus();
  },

  getRemoteStatus() {
    return { status: remote.status, error: remote.error };
  },

  setAuthToken(token) {
    remote.token = token || null;
  },

  /** Publica en el servidor los datos de este navegador (sólo admin, base vacía). */
  async publishLocalData() {
    const [hosts, experiences] = await Promise.all([this.getHosts(), this.getExperiences()]);
    return this.replaceAllData(hosts, experiences);
  },

  // ---------------- RESERVAS ----------------
  /** Crea una reserva y descuenta los cupos. Devuelve la reserva pública y los cupos restantes. */
  async createReservation(nueva) {
    assertWritable();
    if (isOnline()) {
      const data = await api('/api/reservas', { method: 'POST', body: nueva });
      const experiences = await this.getExperiences();
      writeCollection(
        STORAGE_KEYS.EXPERIENCES,
        experiences.map((e) =>
          e.id === nueva.experienciaId ? { ...e, cuposDisponibles: data.cuposDisponibles } : e,
        ),
      );
      rememberReservationCode(data.reserva.codigo);
      return { reserva: data.reserva, cuposDisponibles: data.cuposDisponibles };
    }

    // Sin servidor: todo queda en este navegador
    const experiences = await this.getExperiences();
    const exp = experiences.find((e) => e.id === nueva.experienciaId);
    if (!exp) throw new Error('Esta experiencia ya no está disponible.');
    const disponibles = Number(exp.cuposDisponibles) || 0;
    if (nueva.personas > disponibles) {
      throw new Error(
        disponibles > 0
          ? `Solo quedan ${disponibles} cupos para esta salida.`
          : 'Esta salida ya no tiene cupos.',
      );
    }
    const restantes = disponibles - nueva.personas;
    writeCollection(
      STORAGE_KEYS.EXPERIENCES,
      experiences.map((e) => (e.id === exp.id ? { ...e, cuposDisponibles: restantes } : e)),
    );
    const ts = new Date().toISOString();
    const reserva = {
      ...nueva,
      codigo: newLocalCode(),
      estado: 'pendiente_pago',
      experienciaTitulo: exp.titulo,
      experienciaImagen: exp.imagenPrincipal,
      experienciaDestino: exp.lugar || exp.destino,
      anfitrionesIds: exp.anfitrionesIds || [],
      creadaEn: ts,
      actualizadaEn: ts,
      historial: [{ estado: 'pendiente_pago', fecha: ts }],
    };
    writeLocalReservas([reserva, ...readLocalReservas()]);
    rememberReservationCode(reserva.codigo);
    return { reserva: toPublicReserva(reserva), cuposDisponibles: restantes };
  },

  /** Estado de una reserva a partir de su código (lo que ve el cliente). */
  async getReservation(code) {
    const codigo = normalizeReservationCode(code);
    if (isOnline()) {
      const data = await api(`/api/reservas/${encodeURIComponent(codigo)}`);
      return data.reserva;
    }
    if (remote.status === 'error') assertWritable();
    const found = readLocalReservas().find((r) => r.codigo === codigo);
    if (!found) throw new Error('No encontramos una reserva con ese código.');
    return toPublicReserva(found);
  },

  /** Códigos reservados desde este dispositivo. */
  getMyReservationCodes() {
    try {
      const list = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.MIS_RESERVAS) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  },

  /** Reservas para el panel (el servidor filtra por anfitrión). */
  async listReservations() {
    if (isOnline()) {
      const data = await api('/api/reservas', { auth: true });
      return data.reservas || [];
    }
    return readLocalReservas();
  },

  /** Marca una reserva como pagada, cancelada o la devuelve a pendiente. */
  async updateReservationStatus(code, estado, actorLabel) {
    assertWritable();
    if (isOnline()) {
      const data = await api(`/api/reservas/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: { estado },
        auth: true,
      });
      if (typeof data.cuposDisponibles === 'number') {
        const experiences = await this.getExperiences();
        writeCollection(
          STORAGE_KEYS.EXPERIENCES,
          experiences.map((e) =>
            e.id === data.reserva.experienciaId
              ? { ...e, cuposDisponibles: data.cuposDisponibles }
              : e,
          ),
        );
      }
      return data.reserva;
    }
    const list = readLocalReservas();
    const r = list.find((x) => x.codigo === code);
    if (!r) throw new Error('No encontramos esa reserva.');
    if (r.estado === 'cancelada') throw new Error('Esta reserva ya fue cancelada.');
    if (r.estado === estado) return r;
    if (estado === 'cancelada') {
      const experiences = await this.getExperiences();
      writeCollection(
        STORAGE_KEYS.EXPERIENCES,
        experiences.map((e) =>
          e.id === r.experienciaId
            ? {
                ...e,
                cuposDisponibles: Math.min(
                  Number(e.cuposTotales),
                  Number(e.cuposDisponibles) + r.personas,
                ),
              }
            : e,
        ),
      );
    }
    const ts = new Date().toISOString();
    const updated = {
      ...r,
      estado,
      actualizadaEn: ts,
      historial: [...(r.historial || []), { estado, fecha: ts, por: actorLabel }],
    };
    writeLocalReservas(list.map((x) => (x.codigo === code ? updated : x)));
    return updated;
  },
};
