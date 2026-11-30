import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCmsPath,
  normalizeSecretPath,
  parseAppRoute,
} from './routing';

test('normalizeSecretPath strips slashes and falls back cleanly', () => {
  assert.equal(normalizeSecretPath('/mi-ruta-privada/'), 'mi-ruta-privada');
  assert.equal(normalizeSecretPath('   '), 'estudio-invita-gt');
});

test('parseAppRoute routes public paths to public storefront', () => {
  assert.deepEqual(parseAppRoute('/', 'estudio-invita-gt'), { mode: 'public' });
  assert.deepEqual(parseAppRoute('/admin', 'estudio-invita-gt'), { mode: 'public' });
});

test('parseAppRoute resolves private CMS routes via pathname and hash', () => {
  assert.deepEqual(parseAppRoute('/estudio-invita-gt', 'estudio-invita-gt'), {
    mode: 'cms',
    tab: 'experiences',
  });
  assert.deepEqual(
    parseAppRoute('/estudio-invita-gt/anfitriones', 'estudio-invita-gt'),
    { mode: 'cms', tab: 'hosts' },
  );
  assert.deepEqual(
    parseAppRoute('/#estudio-invita-gt/experiencias', 'estudio-invita-gt'),
    { mode: 'cms', tab: 'experiences' },
  );
  assert.deepEqual(
    parseAppRoute('/#estudio-invita-gt/anfitriones', 'estudio-invita-gt'),
    { mode: 'cms', tab: 'hosts' },
  );
});

test('buildCmsPath constructs hash CMS URLs', () => {
  assert.equal(
    buildCmsPath('experiences', 'mi-clave-99'),
    '/#mi-clave-99/experiencias',
  );
  assert.equal(
    buildCmsPath('hosts', 'mi-clave-99'),
    '/#mi-clave-99/anfitriones',
  );
});
