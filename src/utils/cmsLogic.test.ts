import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cuposQueOcupa,
  getTiposOfrecidos,
  resolveExperienceHosts,
  canSafelyDeleteHost,
  filterHosts,
  filterExperiences,
  validateHostInput,
  validateExperienceInput,
  buildDuplicateExperience,
  parseBackupJson,
  formatGTQ,
  normalizeSocialUrl,
  buildWhatsAppUrl,
  getHostSocialLinks,
  normalizeCollaborationState,
  toggleHostCollaborationSelection,
  acceptCollaborationInvite,
  declineCollaborationInvite,
  getPendingInvitationsForHost,
  isDurationLessThanOneDay,
  format24hTo12h,
  sortTimeSlots,
  normalizeExperienceExtras,
} from './cmsLogic';
import {
  buildExperiencePath,
  buildPublicSearchPath,
  parseAppRoute,
} from './routing';
import {
  buildExperienceDetailViewModel,
  computeReservationTotals,
  generateUpcomingDates,
} from './experienceDetails';
import type { Experience, Host } from '../types/cms';

const sampleHosts: Host[] = [
  {
    id: 'h-jef',
    tipo: 'Guía Individual',
    nombre: 'Jef',
    insignia: 'Élite',
    especialidad: 'Alta montaña',
    fotoUrl: '/img/jef1.webp',
    biografia: 'Guía certificado con más de 100 cumbres.',
    rating: 4.9,
    exploradoresAtendidos: 680,
    estado: 'Activo',
  },
  {
    id: 'h-alatorre',
    tipo: 'Agencia',
    nombre: 'A La Torre GT',
    insignia: 'Pionero',
    especialidad: 'Volcanes y logística',
    fotoUrl: '/img/alatorre-logo.png',
    biografia: 'Agencia pionera en expediciones de Guatemala.',
    rating: 4.9,
    exploradoresAtendidos: 1240,
    estado: 'Activo',
  },
  {
    id: 'h-rony',
    tipo: 'Guía Individual',
    nombre: 'Rony',
    insignia: 'Verificado',
    especialidad: 'Bosque nuboso',
    fotoUrl: '/img/rony1.webp',
    biografia: 'Especialista en Alta Verapaz y selva.',
    rating: 4.8,
    exploradoresAtendidos: 390,
    estado: 'Activo',
  },
];

const sampleExperiences: Experience[] = [
  {
    id: 'exp-1',
    titulo: 'Amanecer en Acatenango',
    destino: 'Sacatepéquez',
    elemento: 'Fuego',
    precioGTQ: 550,
    fechaSalida: '2026-12-12',
    duracion: '2 días / 1 noche',
    cuposTotales: 14,
    cuposDisponibles: 4,
    dificultad: 'Exigente',
    imagenPrincipal: '/img/acatenango.webp',
    descripcion: 'Ascenso guiado frente al Volcán de Fuego.',
    incluye: ['Transporte', 'Camping'],
    anfitrionesIds: ['h-jef', 'h-alatorre'],
    destacada: true,
    idealParaGrupo: true,
  },
  {
    id: 'exp-2',
    titulo: 'Pozas de Semuc Champey',
    destino: 'Alta Verapaz',
    elemento: 'Tierra',
    precioGTQ: 780,
    fechaSalida: '2026-12-19',
    duracion: '3 días / 2 noches',
    cuposTotales: 12,
    cuposDisponibles: 0,
    dificultad: 'Intermedio',
    imagenPrincipal: '/img/momento3.webp',
    descripcion: 'Aventura en Lanquín y cuevas de Kamba.',
    incluye: ['Hospedaje', 'Guía'],
    anfitrionesIds: ['h-rony'],
    destacada: false,
    idealParaGrupo: true,
  },
];

test('resolveExperienceHosts orders Agencia first and deduplicates IDs', () => {
  const resolved = resolveExperienceHosts(
    { anfitrionesIds: ['h-jef', 'h-alatorre', 'h-jef', 'missing-id'] },
    sampleHosts,
  );
  assert.equal(resolved.length, 2);
  assert.equal(resolved[0].id, 'h-alatorre');
  assert.equal(resolved[1].id, 'h-jef');
});

test('canSafelyDeleteHost detects active and total N:M assignments', () => {
  const jefCheck = canSafelyDeleteHost('h-jef', sampleExperiences);
  assert.equal(jefCheck.hasActiveAssignments, true);
  assert.equal(jefCheck.assignedExperiences.length, 1);
  assert.equal(jefCheck.activeExperiences.length, 1);

  const ronyCheck = canSafelyDeleteHost('h-rony', sampleExperiences);
  assert.equal(ronyCheck.hasActiveAssignments, true);
  assert.equal(ronyCheck.activeExperiences.length, 0);

  const freeCheck = canSafelyDeleteHost('h-unknown', sampleExperiences);
  assert.equal(freeCheck.hasActiveAssignments, false);
});

test('filterHosts filters by type, insignia, and search text', () => {
  assert.equal(filterHosts(sampleHosts, '', 'Agencia', 'Todas').length, 1);
  assert.equal(filterHosts(sampleHosts, '', 'Todos', 'Élite').length, 1);
  assert.equal(filterHosts(sampleHosts, 'nuboso', 'Todos', 'Todas')[0].id, 'h-rony');
});

test('filterExperiences filters by element, destination, host N:M, and text', () => {
  assert.equal(filterExperiences(sampleExperiences, '', 'Fuego', 'Todos', 'Todos').length, 1);
  assert.equal(
    filterExperiences(sampleExperiences, '', 'Todos', 'Todos', 'h-alatorre').length,
    1,
  );
  assert.equal(filterExperiences(sampleExperiences, 'Semuc', 'Todos', 'Todos', 'Todos').length, 1);
});

test('validation rejects missing required fields for hosts and experiences', () => {
  const hostErrors = validateHostInput({ nombre: '', rating: 6 });
  assert.ok(hostErrors.nombre);
  assert.ok(hostErrors.rating);

  const expErrors = validateExperienceInput({
    titulo: 'Hi',
    precioGTQ: 0,
    cuposTotales: 10,
    cuposDisponibles: 12,
    anfitrionesIds: [],
  });
  assert.ok(expErrors.titulo);
  assert.ok(expErrors.precioGTQ);
  assert.ok(expErrors.cuposDisponibles);
  assert.ok(expErrors.anfitrionesIds);
});

test('buildDuplicateExperience resets available spots, preserves confirmed hosts, and clears invites', () => {
  const withInvite: Experience = {
    ...sampleExperiences[0],
    invitacionesPendientesIds: ['h-rony'],
  };
  const dup = buildDuplicateExperience(withInvite, 'exp-copy');
  assert.equal(dup.id, 'exp-copy');
  assert.equal(dup.cuposDisponibles, dup.cuposTotales);
  assert.deepEqual(dup.anfitrionesIds, ['h-jef', 'h-alatorre']);
  assert.deepEqual(dup.invitacionesPendientesIds, []);
});

test('parseBackupJson validates structure and formatGTQ formats Quetzales', () => {
  assert.equal(formatGTQ(1250), 'Q 1,250');
  const bad = parseBackupJson('{ "hosts": [] }');
  assert.equal(bad.ok, false);

  const good = parseBackupJson(
    JSON.stringify({ hosts: sampleHosts, experiences: sampleExperiences }),
  );
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.data.hosts.length, 3);
    assert.equal(good.data.experiences.length, 2);
  }
});

test('social URL helpers normalize handles, domains, and WhatsApp numbers', () => {
  assert.equal(
    normalizeSocialUrl('@alatorregt', 'instagram'),
    'https://instagram.com/alatorregt',
  );
  assert.equal(
    normalizeSocialUrl('@jef.explora', 'tiktok'),
    'https://tiktok.com/@jef.explora',
  );
  assert.equal(
    normalizeSocialUrl('facebook.com/alatorregt', 'facebook'),
    'https://facebook.com/alatorregt',
  );
  assert.equal(buildWhatsAppUrl('+502 5555-1234'), 'https://wa.me/50255551234');
  assert.equal(buildWhatsAppUrl('123'), '');

  const links = getHostSocialLinks({
    ...sampleHosts[0],
    instagramUrl: '@jef_gt',
    tiktokUrl: 'https://tiktok.com/@jef_gt',
    whatsappNumber: '+502 4444 5678',
    websiteUrl: 'alatorregt.com',
  });
  assert.equal(links.length, 4);
  assert.deepEqual(
    links.map((l) => l.platform),
    ['instagram', 'tiktok', 'whatsapp', 'website'],
  );
  assert.equal(links[0].href, 'https://instagram.com/jef_gt');
  assert.equal(links[3].href, 'https://alatorregt.com');
});

test('routing parses and builds experience detail and search URLs', () => {
  assert.equal(buildExperiencePath('acatenango'), '/experiencia?id=acatenango');
  assert.deepEqual(parseAppRoute('https://invita-gt.pages.dev/experiencia?id=acatenango'), {
    mode: 'experience',
    id: 'acatenango',
  });
  assert.deepEqual(parseAppRoute('/experiencia.html?id=tikal'), {
    mode: 'experience',
    id: 'tikal',
  });
  assert.equal(buildPublicSearchPath('Fuego'), '/?q=Fuego');
  assert.deepEqual(parseAppRoute('/?q=Fuego'), {
    mode: 'public',
    query: 'Fuego',
  });
});

test('collaboration workflow invites guides instead of auto-confirming and supports accept/decline', () => {
  // Locked host keeps ownership; selecting another guide adds to invitacionesPendientesIds only
  const step1 = toggleHostCollaborationSelection({
    hostId: 'h-jef',
    anfitrionesIds: ['h-alatorre'],
    invitacionesPendientesIds: [],
    lockedHostId: 'h-alatorre',
  });
  assert.deepEqual(step1.anfitrionesIds, ['h-alatorre']);
  assert.deepEqual(step1.invitacionesPendientesIds, ['h-jef']);

  // Clicking locked owner does nothing
  const stepLocked = toggleHostCollaborationSelection({
    hostId: 'h-alatorre',
    anfitrionesIds: step1.anfitrionesIds,
    invitacionesPendientesIds: step1.invitacionesPendientesIds,
    lockedHostId: 'h-alatorre',
  });
  assert.deepEqual(stepLocked.anfitrionesIds, ['h-alatorre']);
  assert.deepEqual(stepLocked.invitacionesPendientesIds, ['h-jef']);

  // Toggling pending guide again cancels invitation
  const stepCancel = toggleHostCollaborationSelection({
    hostId: 'h-jef',
    anfitrionesIds: step1.anfitrionesIds,
    invitacionesPendientesIds: step1.invitacionesPendientesIds,
    lockedHostId: 'h-alatorre',
  });
  assert.deepEqual(stepCancel.invitacionesPendientesIds, []);

  // Admin without lockedHostId sets first selection as confirmed host, second as invited
  const adminFirst = toggleHostCollaborationSelection({
    hostId: 'h-alatorre',
    anfitrionesIds: [],
    invitacionesPendientesIds: [],
  });
  assert.deepEqual(adminFirst.anfitrionesIds, ['h-alatorre']);
  assert.deepEqual(adminFirst.invitacionesPendientesIds, []);

  const adminSecond = toggleHostCollaborationSelection({
    hostId: 'h-rony',
    anfitrionesIds: adminFirst.anfitrionesIds,
    invitacionesPendientesIds: adminFirst.invitacionesPendientesIds,
  });
  assert.deepEqual(adminSecond.anfitrionesIds, ['h-alatorre']);
  assert.deepEqual(adminSecond.invitacionesPendientesIds, ['h-rony']);

  // Accepting / declining moves between pending and confirmed
  const expInvited: Experience = {
    ...sampleExperiences[0],
    anfitrionesIds: ['h-alatorre'],
    invitacionesPendientesIds: ['h-jef', 'h-rony'],
  };
  assert.equal(getPendingInvitationsForHost('h-jef', [expInvited]).length, 1);

  const accepted = acceptCollaborationInvite(expInvited, 'h-jef');
  assert.deepEqual(accepted.anfitrionesIds, ['h-alatorre', 'h-jef']);
  assert.deepEqual(accepted.invitacionesPendientesIds, ['h-rony']);
  assert.equal(getPendingInvitationsForHost('h-jef', [accepted]).length, 0);

  const declined = declineCollaborationInvite(accepted, 'h-rony');
  assert.deepEqual(declined.invitacionesPendientesIds, []);

  const normalized = normalizeCollaborationState(['h-jef'], ['h-jef', 'h-rony'], 'h-alatorre');
  assert.deepEqual(normalized.anfitrionesIds, ['h-alatorre', 'h-jef']);
  assert.deepEqual(normalized.invitacionesPendientesIds, ['h-rony']);
});

test('experience detail builder merges CMS data and reservation totals compute full & 50% advance', () => {
  const acatenangoMock: Experience = {
    ...sampleExperiences[0],
    id: 'acatenango',
    precioGTQ: 250,
    incluye: ['Transporte privado', 'Guía local'],
  };
  const vm = buildExperienceDetailViewModel(acatenangoMock);
  assert.ok(vm.modalidades.length >= 2);
  assert.ok(vm.puntos.length >= 2);
  assert.equal(vm.incluye[0], 'Transporte privado');

  const fullTotals = computeReservationTotals(250, 3, 'total');
  assert.deepEqual(fullTotals, { total: 750, anticipo: 375, resto: 0, aPagar: 750 });

  const advanceTotals = computeReservationTotals(251, 1, 'anticipo');
  assert.deepEqual(advanceTotals, { total: 251, anticipo: 126, resto: 125, aPagar: 126 });
});

test('sub-day detection, time-slot formatting/sorting, and extra fields validation work accurately', () => {
  assert.equal(isDurationLessThanOneDay('3 horas'), true);
  assert.equal(isDurationLessThanOneDay('45 min'), true);
  assert.equal(isDurationLessThanOneDay('Medio día'), true);
  assert.equal(isDurationLessThanOneDay('2 días / 1 noche'), false);
  assert.equal(isDurationLessThanOneDay('1 día'), false);

  assert.equal(format24hTo12h('08:30'), '08:30 am');
  assert.equal(format24hTo12h('14:15'), '02:15 pm');
  assert.equal(format24hTo12h('00:05'), '12:05 am');

  assert.deepEqual(sortTimeSlots(['03:00 pm', '08:00 am', '12:00 pm', '08:00 am']), [
    '08:00 am',
    '12:00 pm',
    '03:00 pm',
  ]);

  const normalized = normalizeExperienceExtras({
    imagenPrincipal: '/img/acatenango.webp',
    galeriaImagenes: ['/img/acatenango.webp', '/img/fuego2.webp', '/img/momento7.webp', '/img/fuego2.webp'],
    seRepite: true,
    fechasRepeticion: ['2026-12-20', '2026-12-15', 'bad-date', '2026-12-15'],
    esMenorAUnDia: true,
    horariosDisponibles: ['04:00 pm', '08:00 am'],
  });
  assert.deepEqual(normalized.galeriaImagenes, ['/img/fuego2.webp', '/img/momento7.webp']);
  assert.deepEqual(normalized.fechasRepeticion, ['2026-12-15', '2026-12-20']);
  assert.deepEqual(normalized.horariosDisponibles, ['08:00 am', '04:00 pm']);

  const missingExtrasErrors = validateExperienceInput({
    ...sampleExperiences[0],
    seRepite: true,
    fechasRepeticion: [],
    esMenorAUnDia: true,
    horariosDisponibles: [],
  });
  assert.ok(missingExtrasErrors.fechasRepeticion);
  assert.ok(missingExtrasErrors.horariosDisponibles);
});

test('detail view model shows custom gallery photos and respects recurring vs single dates', () => {
  const customRecurring: Experience = {
    ...sampleExperiences[0],
    id: 'exp-custom-tour',
    fechaSalida: '2030-12-10',
    galeriaImagenes: ['/img/fuego2.webp', '/img/momento7.webp'],
    seRepite: true,
    fechasRepeticion: ['2030-12-10', '2030-12-14', '2030-12-19'],
    esMenorAUnDia: true,
    horariosDisponibles: ['08:00 am', '02:00 pm'],
    // 10 lugares ocupados el 10 de diciembre
    ocupacion: { '2030-12-10': 10 },
  };

  const vm = buildExperienceDetailViewModel(customRecurring);
  assert.deepEqual(vm.galeria, [
    '/img/acatenango.webp',
    '/img/fuego2.webp',
    '/img/momento7.webp',
  ]);

  // Cupos por fecha: total menos lo ocupado en esa fecha
  const recurringDates = generateUpcomingDates(customRecurring);
  assert.equal(recurringDates.length, 3);
  assert.equal(recurringDates[0].fecha.getDate(), 10);
  assert.equal(recurringDates[0].libres, 4);
  assert.equal(recurringDates[1].fecha.getDate(), 14);
  assert.equal(recurringDates[1].libres, 14);
  assert.equal(recurringDates[2].fecha.getDate(), 19);

  const singleDateExp: Experience = {
    ...customRecurring,
    seRepite: false,
    fechasRepeticion: [],
  };
  const singleDates = generateUpcomingDates(singleDateExp);
  assert.equal(singleDates.length, 1);
  assert.equal(singleDates[0].fecha.getDate(), 10);

  // Nunca se inventan fechas: sin fechas futuras no hay fechas
  const pastOnly: Experience = { ...customRecurring, fechaSalida: '2020-01-01', fechasRepeticion: [] };
  assert.equal(generateUpcomingDates(pastOnly).length, 0);
});

test('tipos de reserva: cupo 1 es individual; privado ocupa todos los cupos', () => {
  const base = { ...sampleExperiences[0], cuposTotales: 1, precioGTQ: 300, tiposReserva: undefined };
  assert.deepEqual(getTiposOfrecidos(base), [{ tipo: 'individual', precio: 300 }]);

  const grupo = {
    ...sampleExperiences[0],
    cuposTotales: 8,
    tiposReserva: { publico: 200, privado: 250, individual: 400 },
  };
  assert.deepEqual(
    getTiposOfrecidos(grupo).map((t) => t.tipo),
    ['publico', 'privado', 'individual'],
  );
  assert.equal(cuposQueOcupa('publico', 3, 8), 3);
  assert.equal(cuposQueOcupa('privado', 3, 8), 8);
  assert.equal(cuposQueOcupa('individual', 1, 8), 8);
});



