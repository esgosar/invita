/**
 * INVITÁ Data Service (dataService.js)
 *
 * Implementa persistencia inmediata en localStorage con interfaz 100% asíncrona (async/await),
 * preparada para migrar sin fricción a Cloudflare D1 (Workers API) o Supabase en producción.
 */

const STORAGE_KEYS = {
  HOSTS: 'invita_cms_hosts_v1',
  EXPERIENCES: 'invita_cms_experiences_v1',
};

export const SEED_HOSTS = [
  {
    id: 'host-alatorre',
    tipo: 'Agencia',
    nombre: 'A La Torre GT',
    insignia: 'Pionero',
    especialidad: 'Expediciones volcánicas y rutas largas',
    fotoUrl: '/img/alatorre-logo.png',
    biografia:
      'Agencia guatemalteca pionera en logística de alta montaña, transporte seguro desde Ciudad de Guatemala y campamentos equipados frente al Fuego.',
    rating: 4.9,
    exploradoresAtendidos: 1240,
    estado: 'Activo',
  },
  {
    id: 'host-jef',
    tipo: 'Guía Individual',
    nombre: 'Jef',
    insignia: 'Élite',
    especialidad: 'Guía líder de alta montaña',
    fotoUrl: '/img/jef1.webp',
    biografia:
      'Más de 180 ascensos completados entre Acatenango, Tajumulco y Santa María. Certificado en primeros auxilios en zonas remotas y manejo de grupos.',
    rating: 4.9,
    exploradoresAtendidos: 680,
    estado: 'Activo',
  },
  {
    id: 'host-natalia',
    tipo: 'Guía Individual',
    nombre: 'Natalia',
    insignia: 'Verificado',
    especialidad: 'Ascensos nocturnos y fotografía',
    fotoUrl: '/img/natalia1.webp',
    biografia:
      'Especialista en rutas al amanecer, ritmo inclusivo para quienes suben su primer volcán y coordinación de salidas grupales con buena vibra.',
    rating: 4.8,
    exploradoresAtendidos: 430,
    estado: 'Activo',
  },
  {
    id: 'host-pablo',
    tipo: 'Guía Individual',
    nombre: 'Pablo',
    insignia: 'Pionero',
    especialidad: 'Rutas ocultas y cañones',
    fotoUrl: '/img/pablo1.webp',
    biografia:
      'Explorador de Huehuetenango y la Sierra de los Cuchumatanes. Conecta comunidades locales con viajeros responsables.',
    rating: 4.9,
    exploradoresAtendidos: 510,
    estado: 'Activo',
  },
  {
    id: 'host-rony',
    tipo: 'Guía Individual',
    nombre: 'Rony',
    insignia: 'Verificado',
    especialidad: 'Bosque nuboso y selva',
    fotoUrl: '/img/rony1.webp',
    biografia:
      'Guía local en Alta Verapaz apasionado por la biodiversidad, las cuevas de Lanquín y las rutas de agua turquesa fuera del circuito tradicional.',
    rating: 4.8,
    exploradoresAtendidos: 390,
    estado: 'Activo',
  },
];

export const SEED_EXPERIENCES = [
  {
    id: 'exp-acatenango',
    titulo: 'Amanecer en la cumbre del Volcán Acatenango',
    destino: 'Sacatepéquez',
    elemento: 'Fuego',
    precioGTQ: 550,
    fechaSalida: '2026-12-12',
    duracion: '2 días / 1 noche',
    cuposTotales: 14,
    cuposDisponibles: 3,
    dificultad: 'Exigente',
    imagenPrincipal: '/img/acatenango.webp',
    descripcion:
      'Subí entre bosque nuboso hasta nuestro campamento base con vista directa a las erupciones del Volcán de Fuego. Salida coordinada en conjunto con equipo completo de camping y comida caliente.',
    incluye: [
      'Transporte ida y vuelta desde Ciudad de Guatemala',
      'Carpas de alta montaña y sleeping térmico',
      'Cena caliente, desayuno y bebidas en campamento',
      'Guía líder + guía de cierre certificados',
    ],
    anfitrionesIds: ['host-alatorre', 'host-jef', 'host-natalia'],
    destacada: true,
    idealParaGrupo: true,
  },
  {
    id: 'exp-semuc',
    titulo: 'Pozas turquesa y ruta oculta a Semuc Champey',
    destino: 'Alta Verapaz',
    elemento: 'Tierra',
    precioGTQ: 780,
    fechaSalida: '2026-12-19',
    duracion: '3 días / 2 noches',
    cuposTotales: 12,
    cuposDisponibles: 4,
    dificultad: 'Intermedio',
    imagenPrincipal: '/img/momento3.webp',
    descripcion:
      'Explorá las terrazas naturales de piedra caliza en Lanquín, caminá al mirador El Mirador y recorré cuevas con guías comunitarios y logística completa.',
    incluye: [
      'Transporte privado 4x4 en tramo Lanquín',
      '2 noches en eco-lodge frente al río Cahabón',
      'Entradas al parque y recorrido en cuevas',
      'Guías locales verificados',
    ],
    anfitrionesIds: ['host-alatorre', 'host-rony', 'host-pablo'],
    destacada: true,
    idealParaGrupo: true,
  },
  {
    id: 'exp-laguna-brava',
    titulo: 'Laguna Brava y Cenotes de Candelaria',
    destino: 'Huehuetenango',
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
  },
  {
    id: 'exp-el-paredon',
    titulo: 'Surf, manglares y atardecer en El Paredón',
    destino: 'Escuintla',
    elemento: 'Agua',
    precioGTQ: 460,
    fechaSalida: '2026-12-14',
    duracion: '1 día completo',
    cuposTotales: 16,
    cuposDisponibles: 5,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/momento4.webp',
    descripcion:
      'Tu primer contacto con las olas del Pacífico chapín. Incluye clase práctica de surf para principiantes, tour en kayak por el manglar y convivencia frente al mar.',
    incluye: [
      'Clase de surf y tabla por 2 horas',
      'Recorrido en kayak por el manglar',
      'Transporte climatizado desde Antigua y Guate',
      'Almuerzo local frente a la playa',
    ],
    anfitrionesIds: ['host-natalia', 'host-jef'],
    destacada: true,
    idealParaGrupo: true,
  },
  {
    id: 'exp-atitlan-aire',
    titulo: 'Vuelo en parapente sobre el Lago de Atitlán',
    destino: 'Sololá',
    elemento: 'Aire',
    precioGTQ: 1100,
    fechaSalida: '2026-12-20',
    duracion: '4 horas',
    cuposTotales: 6,
    cuposDisponibles: 2,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/santamaria.webp',
    descripcion:
      'Despegá desde las montañas de Santa Catarina Palopó y planeá frente a los volcanes San Pedro, Tolimán y Atitlán con pilotos biplaza certificados.',
    incluye: [
      'Vuelo biplaza de 25 a 35 minutos',
      'Equipo completo y GoPro en vuelo',
      'Traslado al punto de despegue',
    ],
    anfitrionesIds: ['host-alatorre', 'host-jef'],
    destacada: true,
    idealParaGrupo: false,
  },
  {
    id: 'exp-rostro-maya',
    titulo: 'Amanecer sagrado y ceremonia de cacao en Rostro Maya',
    destino: 'Sololá',
    elemento: 'Espíritu',
    precioGTQ: 340,
    fechaSalida: '2026-12-21',
    duracion: '1 madrugada',
    cuposTotales: 12,
    cuposDisponibles: 7,
    dificultad: 'Principiante',
    imagenPrincipal: '/img/rostromaya4.webp',
    descripcion:
      'Caminata nocturna suave desde Santa Clara La Laguna hasta la nariz del indio para recibir el primer rayo de sol sobre el lago con cacao artesanal.',
    incluye: [
      'Guía local comunitario',
      'Bebida ceremonial de cacao caliente',
      'Linternas frontales de apoyo',
    ],
    anfitrionesIds: ['host-natalia', 'host-pablo'],
    destacada: false,
    idealParaGrupo: true,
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

    const nextHosts = isEdit
      ? hosts.map((h) => (h.id === saved.id ? saved : h))
      : [saved, ...hosts];

    writeCollection(STORAGE_KEYS.HOSTS, nextHosts);
    return resolveAsync(saved);
  },

  async deleteHost(hostId) {
    const hosts = await this.getHosts();
    const experiences = await this.getExperiences();

    const nextHosts = hosts.filter((h) => h.id !== hostId);
    // Limpieza automática de referencias N:M en experiencias existentes
    const nextExperiences = experiences.map((exp) => ({
      ...exp,
      anfitrionesIds: (exp.anfitrionesIds || []).filter((id) => id !== hostId),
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
    const saved = {
      ...expPayload,
      id: isEdit ? expPayload.id : generateId('exp'),
      precioGTQ: Number(expPayload.precioGTQ),
      cuposTotales: Number(expPayload.cuposTotales),
      cuposDisponibles: Number(expPayload.cuposDisponibles),
      incluye: Array.isArray(expPayload.incluye) ? expPayload.incluye : [],
      anfitrionesIds: Array.isArray(expPayload.anfitrionesIds)
        ? expPayload.anfitrionesIds
        : [],
    };

    const nextExperiences = isEdit
      ? experiences.map((e) => (e.id === saved.id ? saved : e))
      : [saved, ...experiences];

    writeCollection(STORAGE_KEYS.EXPERIENCES, nextExperiences);
    return resolveAsync(saved);
  },

  async duplicateExperience(expId) {
    const experiences = await this.getExperiences();
    const source = experiences.find((e) => e.id === expId);
    if (!source) {
      throw new Error('Experiencia no encontrada para duplicar.');
    }
    const duplicated = {
      ...clone(source),
      id: generateId('exp'),
      titulo: `${source.titulo} (Nueva salida)`,
      cuposDisponibles: source.cuposTotales,
    };
    const nextExperiences = [duplicated, ...experiences];
    writeCollection(STORAGE_KEYS.EXPERIENCES, nextExperiences);
    return resolveAsync(duplicated);
  },

  async deleteExperience(expId) {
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
    writeCollection(STORAGE_KEYS.HOSTS, payload.hosts);
    writeCollection(STORAGE_KEYS.EXPERIENCES, payload.experiences);
    return resolveAsync({
      hosts: payload.hosts,
      experiences: payload.experiences,
    });
  },

  async resetToSeedData() {
    writeCollection(STORAGE_KEYS.HOSTS, SEED_HOSTS);
    writeCollection(STORAGE_KEYS.EXPERIENCES, SEED_EXPERIENCES);
    return resolveAsync({
      hosts: clone(SEED_HOSTS),
      experiences: clone(SEED_EXPERIENCES),
    });
  },
};
