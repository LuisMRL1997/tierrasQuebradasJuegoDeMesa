import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateCatalogs, duplicateKeys } from '../../scripts/dev/content-catalogs.mjs';
import { validateRegion } from '../../scripts/dev/content-region.mjs';
import { assetReferences, missingAssets } from '../../scripts/dev/content-assets.mjs';
import { inspectAssets } from '../../scripts/dev/asset-inventory.mjs';
import { findPython } from '../../scripts/dev/development-environment.mjs';
import { tapTimings } from '../../scripts/ci/test-report.mjs';
import { compareTimings, logTimings } from '../../scripts/dev/timing-analysis.mjs';

test('validador detecta referencias rotas, rangos invertidos y duplicados de catálogos', () => {
  const fixture = {
    C: { hero: { skills: ['a', 'missing', 'a'] } }, ADV: { hero: [] }, ULT: ['unknown'],
    S: { a: [], b: [] }, TAL: { talent: [], talent2: [] }, TAL_ORDER: ['talent', 'talent'],
    CLASS_TALENTS: { hero: ['talent', 'absent'] },
    metadata: { skills: { a: { levels: [3, 1] }, b: { levels: [1] } }, talents: { talent: { level: 4 }, talent2: { level: 1 } } },
    prerequisites: { a: 'b', b: 'a' }, skillSources: ['a', 'a'], talentSources: ['talent'],
    WEAP: [['weapon']], WREQ: [-1], ARM: [{ name: 'armor', req: 0 }], OFFHAND: {},
    WEAPON_FAMILY: [0], ENEMY_AMMO: ['bad'], DUELIST_FAMILIES: [9], THROW_ITEMS: { knife: {} }
  };
  const errors = validateCatalogs(fixture).join('\n');
  for (const word of ['missing', 'duplicado', 'unknown', 'absent', 'rangos superiores', 'ciclo de requisitos',
    'rango anterior', 'WEAP.0', 'ENEMY_AMMO', 'DUELIST_FAMILIES']) assert.match(errors, new RegExp(word));
  assert.deepEqual(duplicateKeys(['a', 'b', 'a', 'a', 'b']), ['a', 'b']);
});

test('validador regional detecta misiones, zonas, botín y enemigos con referencias rotas', () => {
  const region = {
    subzones: { city: 'town' }, start: 'town', exit: { map: 'town', transition: 'exit' },
    quests: ['missing'], merchants: [], trash: { map: 'town', quest: 'missing', interactions: ['bag'] },
    containers: { map: 'town', type: 'box', interactions: [] },
    encounters: [{ map: 'town', interaction: 'fight', region: 'arena', encounter: 'rat' }]
  };
  const data = {
    region, quests: {}, maps: new Map([['town', { npcs: [], transitions: [], interactions: [], combatRegions: [] }]]),
    encounters: { rat: { profile: 'unknown', base: ['rat'], loot: 'bad' } }, profiles: {}, foes: {},
    foeSkills: {}, lootTables: { box: { entries: [{ weight: 0, category: 'item', key: 'missing' }] } },
    containers: {}, items: {}, relics: {}, books: {}, weapons: [], isGearKey: () => false
  };
  const errors = validateRegion(data).join('\n');
  for (const phrase of ['region.quests', 'region.exit', 'region.trash', 'encounter.region',
    'encounter.rat.profile', 'encounter.rat.foe', 'encounter.rat.loot', 'loot.box.weight', 'loot.box.entry']) {
    assert.ok(errors.includes(phrase), phrase);
  }
});

test('auditoría solo lee recursos, identifica faltantes y compara duplicados por contenido', async t => {
  const root = mkdtempSync(join(tmpdir(), 'tq-media-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'assets'));
  for (const [name, content] of [['a.glb', 'abc'], ['b.glb', 'abc'], ['c.glb', 'abd']]) {
    writeFileSync(join(root, 'assets', name), content);
  }
  const paths = ['assets/a.glb', 'assets/b.glb', 'assets/c.glb'];
  const catalogue = { some: { asset: paths[0] }, other: [paths[0], paths[1], 'assets/missing.ogg'] };
  assert.deepEqual(assetReferences(catalogue), [...paths.slice(0, 2), 'assets/missing.ogg']);
  assert.deepEqual(missingAssets(root, paths), []);
  assert.match(missingAssets(root, ['assets/missing.ogg'])[0], /inexistente/);
  const report = await inspectAssets(root, paths);
  assert.equal(report.bytes, 9);
  assert.deepEqual(report.duplicates, [{ bytes: 3, paths: paths.slice(0, 2), repeatedBytes: 3 }]);
});

test('diagnóstico busca Python 3 con alternativas sin instalar ni leer secretos', () => {
  const calls = [];
  const found = findPython((program, args) => {
    calls.push([program, args]);
    return calls.length === 2 ? { ok: true, stdout: 'Python 3.12.1' } : { ok: false, stdout: '' };
  });
  assert.equal(found.version, 'Python 3.12.1');
  assert.equal(calls.length, 2);
  assert.equal(findPython(() => ({ ok: false, stdout: '' })), null);
});

test('duraciones TAP incluyen fallos y omiten suites y pruebas saltadas', () => {
  const log = [
    'ok 1 - rápido', '  ---', '  duration_ms: 2.5', "  type: 'test'", '  ...',
    'not ok 2 - lento', '  ---', '  duration_ms: 1000', '  ...',
    'ok 3 - agrupador', '  ---', '  duration_ms: 1005', "  type: 'suite'", '  ...',
    'ok 4 - saltado # SKIP', '  ---', '  duration_ms: 12345', '  ...'
  ].join('\n');
  assert.deepEqual(tapTimings(log), [
    { name: 'rápido', status: 'pass', ms: 2.5 }, { name: 'lento', status: 'fail', ms: 1000 }
  ]);
});

test('comparación E2E distingue 2 y 4 jugadores y excluye nombres ambiguos', () => {
  const current = logTimings([
    '2026-01-01 [E2E] Inicio: campaña con 2 jugadores',
    '[E2E] Inicio: victoria', '[E2E] victoria: 3.5 s',
    '[E2E] Inicio: campaña con 4 jugadores', '[E2E] victoria: 2 s',
    '[E2E] victoria: 5 s'
  ].join('\n'));
  const baseline = logTimings('[E2E] Inicio: campaña con 2 jugadores\n[E2E] victoria: 2 s\n[E2E] Inicio: campaña con 4 jugadores\n[E2E] victoria: 1 s');
  assert.equal(current.length, 3);
  assert.equal(compareTimings(current, baseline).length, 1);
  assert.equal(compareTimings(current, baseline)[0].deltaMs, 1500);
});
