import test from 'node:test';
import assert from 'node:assert/strict';
import { createCommandSession } from '../../js/engine/command-session.mjs';
import { CLASS_TALENTS } from '../../js/data/progression-metadata.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';
import { EXAMPLE_METADATA } from '../fixtures/progression-example.mjs';

const session = () => createCombatSession({ progressionMetadata: EXAMPLE_METADATA });
const barbarian = (overrides = {}) => ({
  id: 'p0', name: 'Ada', cls: 'barbaro', level: 1, attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0], weapon: 0,
  gear: { armor: 1, relics: [] }, offhand: 'none', talents: ['baIra'], learned: { strike: 1 }, ...overrides
});
const sheet = (overrides = {}) => ({
  name: 'Ada', cls: 'barbaro', portrait: 1, weapon: 0, attrs: [5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  learned: { strike: 1 }, talents: ['baIra'], ...overrides
});
const create = hero => createCommandSession({ randomSeed: 1, progressionMetadata: EXAMPLE_METADATA })
  .dispatch({ type: 'game.create', party: [hero] });
const codes = (game, hero) => game.buildProgression.creationIssues(hero).map(issue => issue.code);

test('la creación exige una ofensiva inicial y avisa sin bloquear por los puntos reservados', () => {
  const game = session();
  assert.deepEqual(codes(game, barbarian()), []);
  assert.deepEqual(codes(game, barbarian({ learned: { knockdown: 1 } })), ['INITIAL_OFFENSE']);
  assert.deepEqual(codes(game, barbarian({ attrs: Array(10).fill(0), talents: [], learned: {} })),
    ['ATTRIBUTES', 'SKILL', 'INITIAL_OFFENSE', 'TALENT']);
  assert.match(game.buildProgression.creationWarnings(barbarian({ learned: {} }))[0], /puedes reservarlos/);
  assert.equal(create(sheet()).ok, true);
  assert.equal(create(sheet({ learned: { knockdown: 1 } })).code, 'INVALID_CHARACTER');
});

test('sin metadatos la creación no exige ofensiva inicial', () => {
  assert.deepEqual(codes(createCombatSession(), barbarian({ learned: { knockdown: 1 } })), []);
});

test('el nivel del catálogo limita cada rango y cada talento', () => {
  const game = session();
  const hero = barbarian({ learned: { charge: 1 } });
  assert.equal(game.canRank(hero, 'charge'), false);
  assert.deepEqual(game.buildProgression.evaluate(hero, 'skill', 'charge').requirements, ['Requiere nivel 3.']);
  hero.level = 3;
  assert.equal(game.canRank(hero, 'charge'), true);
  const novice = barbarian({ talents: ['baStrength'] });
  assert.equal(game.initialTalent(novice), false);
  assert.equal(game.initialTalent({ ...novice, level: 2 }), true);
});

test('una recomendación negativa o un descarte no impiden aprender', () => {
  const game = session();
  const hero = barbarian({ level: 2, learned: { knockdown: 1 }, discarded: { skills: ['lowKick'], talents: [] } });
  assert.equal(game.buildProgression.evaluate(hero, 'skill', 'lowKick').status, 'discarded');
  assert.equal(game.canRank(hero, 'lowKick'), true);
  assert.equal(game.buildProgression.evaluate(hero, 'skill', 'shout').status, 'lowCompat');
  assert.equal(game.canRank(hero, 'shout'), true);
});

test('el repertorio completo de las siete clases solo contiene claves de catálogo', () => {
  const game = createCombatSession();
  for (const cls of Object.keys(CLASS_TALENTS)) {
    const hero = barbarian({ cls, talents: [], learned: {} });
    const all = game.buildProgression.repertoire(hero);
    assert.ok(all.skill.length > 0 && all.talent.length > 0, cls);
    for (const [kind, keys] of Object.entries(all)) {
      for (const key of keys) {
        assert.doesNotThrow(() => game.buildProgression.evaluate(hero, kind, key), `${cls} ${key}`);
        assert.ok(game.characterOperations.changeDiscard(hero, kind, key), `${cls} ${key}`);
      }
    }
  }
});

test('los descartes viajan en la ficha y en el guardado, y las partidas antiguas siguen valiendo', () => {
  const discarded = { skills: ['charge'], talents: ['baStrength'] };
  const result = create(sheet({ discarded }));
  assert.deepEqual(result.snapshot.party[0].discarded, discarded);
  assert.equal(create(sheet({ discarded: { skills: ['nada'] } })).code, 'INVALID_CHARACTER');

  const game = createCombatSession();
  const save = structuredClone(result.snapshot);
  assert.ok(game.validImport(structuredClone(save)));
  assert.deepEqual(game.initState(structuredClone(save)).party[0].discarded, discarded);
  delete save.party[0].discarded;
  assert.ok(game.validImport(structuredClone(save)));
  save.party[0].discarded = { skills: ['<img>'] };
  assert.ok(!game.validImport(save));
});

test('el refugio no avanza con atributos sin repartir, pero sí con puntos de habilidad', () => {
  const game = createCombatSession();
  const state = { phase: 'victory', stage: 0, party: [barbarian({ upgrade: 1, tp: 0 })] };
  assert.equal(game.campOperations.advanceMission(structuredClone(state)), null);
  assert.equal(game.campOperations.advanceMission(structuredClone(state), { allowPending: true }), 'encounter');
  state.party[0].upgrade = 0;
  assert.equal(game.campOperations.advanceMission(state), 'encounter');
});

test('otra escuela no permite saltarse la ofensiva inicial del Zahorí', () => {
  const game = createCombatSession({progressionMetadata: {skills: {immolate: {categories: ['initialOffense']}}}});
  const zahori = (school, learned) => barbarian({cls: 'conjurador', talents: [school], learned});
  assert.ok(codes(game, zahori('water', {conjbread: 1})).includes('INITIAL_OFFENSE'));
  assert.ok(codes(game, zahori('fire', {conjbread: 1})).includes('INITIAL_OFFENSE'));
  assert.ok(!codes(game, zahori('fire', {immolate: 1})).includes('INITIAL_OFFENSE'));
});

test('la técnica gratuita de una escuela respeta el nivel de su primer rango', () => {
  const game = createCombatSession({progressionMetadata: {skills: {waterlash: {levels: [3]}}}});
  const hero = barbarian({cls: 'conjurador', talents: ['water'], learned: {}});
  assert.equal(game.rank(hero, 'waterlash'), 0);
  assert.equal(game.canRank(hero, 'waterlash'), false);
  hero.level = 3;
  assert.equal(game.rank(hero, 'waterlash'), 1);
});

test('las condiciones de reliquia reconocen la instancia equipada', () => {
  const metadata = {skills: {strike: {synergies: [{when: {relic: ['beggarCore']}}]}}};
  const game = createCombatSession({progressionMetadata: metadata});
  game.state = {party: [], relicInventory: [{id: 'r1', key: 'beggarCore'}]};
  const status = relics => game.buildProgression
    .evaluate(barbarian({gear: {armor: 1, relics}}), 'skill', 'strike').status;
  assert.equal(status(['r1']), 'recommended');
  assert.equal(status(['r2']), 'neutral');
  assert.equal(status([]), 'neutral');
});

test('el repertorio del Zahorí incluye Invocar dragón antes de Tempestad', () => {
  const game = createCombatSession();
  const hero = barbarian({cls: 'conjurador', talents: [], learned: {}});
  assert.ok(game.buildProgression.repertoire(hero).skill.includes('invokedragon'));
  assert.ok(game.characterOperations.changeDiscard(hero, 'skill', 'invokedragon'));
});
