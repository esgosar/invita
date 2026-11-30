import test from 'node:test';
import assert from 'node:assert/strict';
import {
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
} from './cmsLogic';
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

test('buildDuplicateExperience resets available spots and preserves N:M hosts', () => {
  const dup = buildDuplicateExperience(sampleExperiences[0], 'exp-copy');
  assert.equal(dup.id, 'exp-copy');
  assert.equal(dup.cuposDisponibles, dup.cuposTotales);
  assert.deepEqual(dup.anfitrionesIds, ['h-jef', 'h-alatorre']);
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
