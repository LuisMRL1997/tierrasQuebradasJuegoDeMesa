import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRESSION_METADATA } from '../../js/data/progression-metadata.mjs';
import { S } from '../../js/data/catalogs.mjs';
import { TAL } from '../../js/data/talents.mjs';
import { matchesCondition } from '../../js/systems/build-conditions.mjs';
import { toggleDiscard, validDiscards } from '../../js/systems/build-discards.mjs';
import { createBuildRecommendations } from '../../js/systems/build-recommendations.mjs';
import { createProgressionRules, progressionMetadataErrors } from '../../js/systems/progression-rules.mjs';
import { previousTalentRank } from '../../js/systems/character-talents.mjs';
import { menuEntries } from '../../js/ui/action-menu-model.mjs';
import { createBuildAdvice } from '../../js/ui/build-advice.mjs';
import { filterSkillItems } from '../../js/ui/creator-cards.mjs';
import { EXAMPLE_METADATA } from '../fixtures/progression-example.mjs';

const rank = (player, key) => player.learned[key] ?? 0;
const rules = createProgressionRules(EXAMPLE_METADATA);
const recommendations = createBuildRecommendations({
  rules, rank,
  attribute: (player, index) => player.attrs[index],
  weaponFamily: () => 'axe',
  weaponHands: weapon => (weapon === 1 ? 2 : 1),
  maxRank: () => 5,
  prerequisite: () => undefined,
  nameOf: (kind, key) => key
});
const player = overrides => ({
  level: 1, weapon: 0, offhand: 'none', attrs: Array(10).fill(0), learned: {}, talents: [], ...overrides
});
const status = (hero, key, kind = 'skill') => recommendations.evaluate(hero, kind, key).status;

test('los catálogos reales y el ejemplo cumplen el formato', () => {
  assert.deepEqual(progressionMetadataErrors(PROGRESSION_METADATA, { skills: S, talents: TAL }), []);
  assert.deepEqual(progressionMetadataErrors(EXAMPLE_METADATA, { skills: S, talents: TAL }), []);
});

test('la validación señala claves, campos, categorías, niveles y condiciones erróneas', () => {
  const errors = progressionMetadataErrors({
    skills: {
      nada: {},
      pummel: { categoria: [], categories: ['otra', 'initialOffense'], levels: [2] },
      charge: { levels: [0], synergies: [{ when: { skill: 'x' } }, { when: { any: [] } }, {}] }
    },
    talents: { baIra: { level: 0, affinity: [{ when: { weapon: 1 } }] } }
  }, { skills: S, talents: TAL });
  for (const fragment of ['skills.nada: no existe', 'campo desconocido «categoria»', 'categoría desconocida «otra»',
    'ofensiva inicial', '«levels»', 'habilidad desconocida «x»', '«any» espera', 'condición no válida',
    '«level» no válido', '«weapon» espera']) {
    assert.ok(errors.some(error => error.includes(fragment)), `falta ${fragment}: ${errors.join(' | ')}`);
  }
});

test('el nivel exigido se define por rango y por defecto es 1', () => {
  assert.equal(rules.requiredLevel('skill', 'charge', 2), 3);
  assert.equal(rules.requiredLevel('skill', 'charge', 4), 1);
  assert.equal(rules.requiredLevel('talent', 'baStrength'), 2);
  assert.equal(rules.requiredLevel('skill', 'pummel'), 1);
  assert.equal(rules.levelMet({ level: 2 }, 'skill', 'charge', 2), false);
});

test('las condiciones se combinan sin reglas por habilidad', () => {
  const build = { rank, weaponHands: () => 2 };
  const hero = player({ learned: { charge: 2 }, offhand: 'shield', gear: { armor: 1, relics: ['a'] } });
  assert.ok(matchesCondition({ skill: 'charge', minRank: 2 }, hero, build));
  assert.ok(!matchesCondition({ skill: 'charge', minRank: 3 }, hero, build));
  assert.ok(matchesCondition({ all: [{ armor: [1] }, { relic: ['a'] }, { weaponHands: 2 }] }, hero, build));
  assert.ok(matchesCondition({ any: [{ talent: 'baIra' }, { offhand: ['shield'] }] }, hero, build));
  assert.ok(!matchesCondition({ not: { offhand: ['shield'] } }, hero, build));
});

test('cada estado llega con su motivo y cambia al cambiar la build', () => {
  const hero = player();
  assert.equal(status(hero, 'charge'), 'neutral');
  assert.equal(status(hero, 'shout'), 'lowCompat');
  hero.attrs[5] = 3;
  assert.equal(status(hero, 'shout'), 'recommended');

  hero.learned.knockdown = 1;
  assert.deepEqual(recommendations.evaluate(hero, 'skill', 'charge').reasons, ['Derriba justo después de cargar.']);
  assert.equal(status(hero, 'lowKick'), 'obsolete');
  hero.talents.push('baIra');
  assert.deepEqual(recommendations.evaluate(hero, 'skill', 'prepare').reasons, ['Redundante con baIra.']);
  assert.equal(status(hero, 'prepare'), 'notRecommended');
  assert.equal(status(hero, 'disarm'), 'neutral');
  Object.assign(hero, { offhand: 'shield', learned: { charge: 1 } });
  assert.equal(status(hero, 'disarm'), 'notRecommended');
});

test('las sinergias e incompatibilidades directas valen en los dos sentidos', () => {
  assert.equal(status(player({ learned: { charge: 1 } }), 'knockdown'), 'recommended');
});

test('el orden pone delante lo recomendado y detrás lo descartado sin alterar el resto', () => {
  const hero = player({ learned: { knockdown: 1 } });
  toggleDiscard(hero, 'skill', 'pummel');
  assert.deepEqual(recommendations.sort(hero, 'skill', ['pummel', 'lowKick', 'disarm', 'maneuver', 'charge']),
    ['charge', 'disarm', 'maneuver', 'lowKick', 'pummel']);
});

test('los requisitos de aprendizaje tienen prioridad sobre la recomendación', () => {
  const hero = player({ learned: { charge: 1, knockdown: 1 }, weapon: 1 });
  toggleDiscard(hero, 'skill', 'pummel');
  const keys = ['charge', 'lowKick', 'pummel', 'disarm'];
  assert.deepEqual(recommendations.sort(hero, 'skill', keys), ['disarm', 'lowKick', 'pummel', 'charge']);
  hero.level = 3;
  assert.deepEqual(recommendations.sort(hero, 'skill', keys), ['charge', 'disarm', 'lowKick', 'pummel']);
  hero.level = 1;
  assert.deepEqual(recommendations.sort(hero, 'talent', ['baStrength', 'baIra']), ['baIra', 'baStrength']);
});

test('descartar es reversible y solo admite claves existentes', () => {
  const hero = player();
  assert.ok(toggleDiscard(hero, 'skill', 'pummel'));
  assert.equal(status(hero, 'pummel'), 'discarded');
  toggleDiscard(hero, 'skill', 'pummel');
  assert.equal(status(hero, 'pummel'), 'neutral');
  assert.equal(toggleDiscard(hero, 'otro', 'pummel'), false);
  const catalogs = { skills: key => key in S, talents: key => key in TAL };
  assert.ok(validDiscards(undefined, catalogs));
  assert.ok(validDiscards({ skills: ['pummel'], talents: [] }, catalogs));
  for (const value of [null, [], { skills: 'pummel' }, { skills: ['<x>'] }, { otra: [] }]) {
    assert.ok(!validDiscards(value, catalogs), JSON.stringify(value));
  }
});

test('el rango previo de un talento sale de su clave', () => {
  assert.equal(previousTalentRank('baStrength'), undefined);
  assert.equal(previousTalentRank('baStrength2'), 'baStrength');
  assert.equal(previousTalentRank('radFortitude4'), 'radFortitude3');
});

test('el creador filtra por clasificación y categoría', () => {
  const cards = [{ build: 'recommended', categories: ['control'] }, { build: 'discarded', categories: [] }];
  assert.deepEqual(filterSkillItems(cards, 'recommended'), [cards[0]]);
  assert.deepEqual(filterSkillItems(cards, 'discarded'), [cards[1]]);
  assert.deepEqual(filterSkillItems(cards, 'category:control'), [cards[0]]);
});

test('la vista escapa los motivos y mantiene juntos los rangos de un talento', () => {
  const advice = createBuildAdvice({
    progression: {
      evaluate: (hero, kind, key) => ({ status: 'notRecommended', reasons: ['<b>motivo</b>'], categories: [],
        requirements: ['Requiere nivel 3.'], discarded: false }),
      sort: (hero, kind, keys) => ['baIra', 'baStrength2', 'baStrength'].filter(key => keys.includes(key)),
      nameOf: (kind, key) => key
    },
    owns: () => false,
    escape: text => text.replaceAll('<', '&lt;')
  });
  const card = advice.card({}, 'p0', 'skill', 'pummel');
  assert.match(card.attributes, /data-build="notRecommended"/);
  assert.match(card.notes, /&lt;b>motivo/);
  assert.match(card.notes, /Requiere nivel 3\./);
  assert.match(card.notes, /data-discard="p0,skill,pummel"/);
  assert.deepEqual(advice.sortFamilies({}, ['baStrength', 'baStrength2', 'baIra']),
    ['baIra', 'baStrength', 'baStrength2']);
});

test('los rangos bloqueados de los talentos no arrastran su familia a las primeras posiciones', () => {
  const catalog = createProgressionRules({
    skills: {},
    talents: { baStrength: {}, baStrength2: { level: 4 }, baStrength3: { level: 7 }, baIra: {} }
  });
  const progression = createBuildRecommendations({
    rules: catalog, rank, attribute: () => 0, weaponFamily: () => 'axe',
    weaponHands: () => 1, maxRank: () => 5, prerequisite: (kind, key) => previousTalentRank(key),
    nameOf: (kind, key) => key
  });
  const advice = createBuildAdvice({ progression, owns: (hero, kind, key) => hero.talents.includes(key),
    escape: String });
  const hero = player({ talents: ['baStrength'] });
  const keys = ['baStrength', 'baStrength2', 'baStrength3', 'baIra'];
  assert.deepEqual(advice.sortFamilies(hero, keys), ['baStrength', 'baIra', 'baStrength2', 'baStrength3']);
  hero.level = 4;
  assert.deepEqual(advice.sortFamilies(hero, keys), ['baStrength', 'baStrength2', 'baIra', 'baStrength3']);
});

test('las categorías declaradas deciden la carpeta de combate', () => {
  const buttons = ['pummel', 'shout'].map(skillKey => ({ skillKey, title: skillKey }));
  const count = (skillCategories, path) => menuEntries(path, {
    actor: { actions: 1 }, buttons, skillDef: key => [key, key === 'pummel' ? 'self' : 'enemy'], skillCategories
  }).map(entry => entry.key);
  assert.deepEqual(count(key => rules.categories('skill', key), 'skills/offensive'), ['pummel']);
  assert.deepEqual(count(undefined, 'skills/offensive'), ['shout']);
});
