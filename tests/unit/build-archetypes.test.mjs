import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_ARCHETYPES } from '../../js/data/build-archetypes.mjs';
import { createBuildProgression } from '../../js/systems/build-progression.mjs';
import { createBuildArchetypes, archetypeErrors } from '../../js/systems/build-archetypes.mjs';
import { PROGRESSION_METADATA } from '../../js/data/progression-metadata.mjs';
import { createProgressionRules } from '../../js/systems/progression-rules.mjs';

const catalogs = {};
for (const cls of Object.keys(BUILD_ARCHETYPES)) {
  const abilities = await import(`../../js/data/classes/${cls}/abilities.mjs`);
  const talents = await import(`../../js/data/classes/${cls}/talents.mjs`);
  catalogs[cls] = { skills: abilities.abilities, talents: talents.talents };
}
const talents = Object.assign({}, ...Object.values(catalogs).map(c => c.talents));
const rules = createProgressionRules(PROGRESSION_METADATA);
const rank = (p, key) => p.learned?.[key] ?? 0;
const create = overrides => createBuildArchetypes({
  rank, talents, maxRank: key => ['link', 'imitate'].includes(key) ? 1 : 5,
  repertoire: p => ({ skill: Object.keys(catalogs[p.cls].skills), talent: Object.keys(catalogs[p.cls].talents) }),
  skillPool: p => Object.keys(catalogs[p.cls].skills),
  evaluate: (p, kind, key) => ({ status: 'neutral', requirements: rules.levelMet(p, kind, key, kind === 'skill' ? rank(p, key) + 1 : 1) ? [] : ['Nivel pendiente'] }),
  ...overrides
});
const player = (cls, overrides = {}) => ({ cls, level: 1, learned: {}, talents: [], ...overrides });
const profile = (system, p, id) => system.profiles(p).find(item => item.id === id);

test('todos los arquetipos se validan contra los catálogos de sus siete clases', () => {
  assert.equal(Object.keys(BUILD_ARCHETYPES).length, 7);
  assert.deepEqual(archetypeErrors(BUILD_ARCHETYPES, catalogs), []);
});
test('la validación detecta referencias ajenas, duplicadas y escuelas incompatibles', () => {
  const broken = { conjurador: [{ id: 'x', name: 'X', description: 'X', skills: ['acDis', 'acDis'], talents: ['ecoSolo'], attributes: [99], schools: ['normality', 'distortion'] }] };
  const errors = archetypeErrors(broken, catalogs);
  assert.ok(errors.some(error => error.includes('acDis')));
  assert.ok(errors.some(error => error.includes('ecoSolo')));
  assert.ok(errors.some(error => error.includes('atributo')));
  assert.ok(errors.some(error => error.includes('incompatibles')));
});
test('un personaje sin elecciones no recibe una especialización falsa', () => {
  const p = player('arcanista');
  assert.ok(create().profiles(p).every(item => item.matched === 0));
});
test('proyectiles y vacío pueden coexistir; mejorar un rango no infla la afinidad', () => {
  const system = create();
  const p = player('arcanista', { learned: { acVolley: 1, acVoid: 1 }, talents: ['acCarve'] });
  assert.ok(profile(system, p, 'proyectiles').matched > 0);
  assert.ok(profile(system, p, 'vacio').matched > 0);
  const upgraded = { ...p, learned: { ...p.learned, acVolley: 3 }, talents: [...p.talents, 'acCarve2'] };
  assert.equal(profile(system, p, 'proyectiles').matched, profile(system, upgraded, 'proyectiles').matched);
  assert.equal(system.profiles(p)[0].id, 'proyectiles');
});
test('el Místico distingue Vínculo e Imitar, sin bloquear el híbrido', () => {
  const system = create();
  const p = player('mistico', { learned: { link: 1 }, talents: ['ecoSym'] });
  assert.equal(profile(system, p, 'imitador').matched, 0);
  assert.ok(profile(system, p, 'simbionte').matched > 0);
  const hybrid = { ...p, learned: { link: 1, imitate: 1 }, talents: ['ecoSym', 'ecoReturn'] };
  assert.ok(profile(system, hybrid, 'parasito').matched > 0);
  assert.ok(profile(system, hybrid, 'simbionte').matched > 0);
});
test('las sugerencias respetan el repertorio, los rangos y los requisitos consultados', () => {
  const system = create();
  const p = player('arcanista', { learned: { acVolley: 5 }, talents: ['acCarve'] });
  const advice = system.suggestions(p, 'proyectiles');
  assert.ok(!advice.skills.some(s => s.key === 'acVolley'));
  assert.ok(advice.skills.find(s => s.key === 'acExtract').requirements.length);
  assert.ok(advice.talents.find(t => t.key === 'acCarve2').requirements.length);
  assert.ok(!advice.talents.some(t => t.key === 'acCarve' || t.key === 'acCarve3'));
  assert.equal(system.suggestions(p, 'simbionte'), null);
});
test('Zahorí muestra escuelas futuras sin presentarlas como adquiribles ahora', () => {
  const system = create({ skillPool: () => ['fireball', 'immolate'] });
  const p = player('conjurador', { talents: ['fire'], learned: { fireball: 1 } });
  const advice = system.suggestions(p, 'fuego-aire');
  assert.deepEqual(advice.pendingSchools, ['air']);
  assert.equal(advice.skills.find(s => s.key === 'windcut').inCurrentPool, false);
  assert.equal(advice.skills.find(s => s.key === 'immolate').inCurrentPool, true);
});
test('Normalidad y Disformidad no se recomiendan simultáneamente como escuelas adquiribles', () => {
  const p = player('conjurador', { talents: ['normality'] });
  const advice = create().suggestions(p, 'disformidad');
  assert.deepEqual(advice.conflictingSchools, ['distortion']);
});
test('las consultas no alteran los personajes ni gastan recursos', () => {
  const p = player('mistico', { learned: { imitate: 1 }, talents: ['ecoReturn'], tp: 1, upgrade: 1 });
  const saved = structuredClone(p);
  const system = create();
  system.profiles(p);
  system.suggestions(p, 'parasito');
  assert.deepEqual(p, saved);
});

test('el servicio de progresión expone arquetipos sin modificar el consejo existente', () => {
  const game = createBuildProgression({
    rules, skills: catalogs.arcanista.skills, talents,
    classSkills: p => Object.keys(catalogs[p.cls].skills),
    classTalents: p => Object.keys(catalogs[p.cls].talents),
    skillPool: p => Object.keys(catalogs[p.cls].skills),
    rank, maxRank: () => 5, attribute: () => 0,
    weaponFamily: () => 0, weaponHands: () => 1
  });
  const p = player('arcanista', { learned: { acDis: 1 } });
  const original = game.evaluate(p, 'skill', 'acTeleport');
  assert.equal(game.archetypeProfiles(p)[0].id, 'taquiones');
  assert.ok(game.archetypeAdvice(p, 'espacio').skills.some(item => item.key === 'acTeleport'));
  assert.deepEqual(game.evaluate(p, 'skill', 'acTeleport'), original);
  assert.equal(original.status, 'neutral');
});

test('una combinación distingue requisitos aprendidos de los efectos durante el combate', () => {
  const system = create();
  const p = player('arcanista', { learned: { acVolley: 1, acExtract: 1 }, talents: ['acCarve', 'acCarve2'] });
  const combo = system.suggestions(p, 'proyectiles').synergies[0];
  assert.deepEqual(combo.missingTalents, ['acCarve3']);
  assert.equal(combo.learned, false);
  const acquired = { ...p, talents: [...p.talents, 'acCarve3'] };
  assert.equal(system.suggestions(acquired, 'proyectiles').synergies[0].learned, true);
});
