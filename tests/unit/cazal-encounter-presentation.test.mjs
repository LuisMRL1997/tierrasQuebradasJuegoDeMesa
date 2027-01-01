import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../../js/exploration/state.mjs';
import { encounterFigures, encounterOpening, nearbyEncounter, showsEncounter } from '../../js/exploration/encounter-presentation.mjs';
import { urbanAmbience } from '../../js/exploration/urban-ambience.mjs';
import { cazalCivilians } from '../../js/characters3d/cazal-civilians.mjs';
import { characterPresets } from '../../js/characters3d/presets.mjs';
import { AMBIENCE_SOUNDS } from '../../js/audio/catalog/ambience.mjs';
import { mapUnit } from '../../js/combat3d/unit-mapper.mjs';

const map = id => ({ encounters: [], ...JSON.parse(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url))) });
const party = [{ id: 'p1' }];

test('Cazal muestra las mismas especies y roles que el combate sin reproducir todo el enjambre', () => {
  const street = map('cazal-streets');
  const figures = encounterFigures(street, party);
  assert.deepEqual(figures.find(({ id }) => id === 'ratas-basurero').models.map(model => model.config.species),
    ['rat', 'rat', 'rat']);
  assert.deepEqual(figures.find(({ id }) => id === 'matones-este').models.map(model => model.kind),
    ['monster', 'monster']);
  assert.ok(figures.find(({ id }) => id === 'acecho-cazal').item.hidden);
  const sewer = map('cazal-sewers');
  const crocodiles = encounterFigures(sewer, party).find(({ id }) => id === 'cocodrilo').models;
  assert.deepEqual(crocodiles.map(({ config }) => config.species), ['crocodile']);
  const crocodile = mapUnit({ id: 'boss', foeKind: 'sewerCrocodile' }, 'enemy');
  assert.equal(crocodile.anatomy, 'crocodile');
  assert.equal(crocodile.config.species, crocodiles[0].config.species);
  assert.ok(encounterFigures(map('cazal-warehouse'), party)[0].item.hidden);
  assert.deepEqual(encounterFigures({ id: 'otro-mapa', interactions: [], encounters: [] }, party), []);
});

test('la presentación previa es declarativa y solo se anuncia para un combate recién iniciado en este escenario', () => {
  const street = map('cazal-streets');
  const explore = createState(street.id, party);
  const next = { ...explore, combat: { scenario: street.id, encounter: 'ratas-basurero' } };
  const opening = encounterOpening(street, explore, next);
  assert.deepEqual(opening, { line: '¡Chik, chik, chik!', sound: 'amb.scrabble' });
  assert.ok(AMBIENCE_SOUNDS[opening.sound]);
  assert.equal(encounterOpening(street, next, next), null);
  assert.equal(encounterOpening(street, null, next), null);
  assert.equal(encounterOpening(street, explore, { ...next, combat: { ...next.combat, scenario: 'otro' } }), null);
});

test('la aparición del grupo sigue el descubrimiento y la victoria, no el estado local de un modelo', () => {
  const sewer = map('cazal-sewers');
  const boss = sewer.interactions.find(item => item.id === 'cocodrilo');
  const initial = createState(sewer.id, party);
  const discovered = { ...initial, discovered: [`${sewer.id}/${boss.id}`] };
  assert.equal(nearbyEncounter(boss, boss, 12), true);
  assert.equal(nearbyEncounter(boss, { x: -14, z: 2 }, 12), false);
  assert.equal(showsEncounter(sewer, initial, boss), false);
  assert.equal(showsEncounter(sewer, discovered, boss), true);
  assert.equal(showsEncounter(sewer, { ...discovered, encounters: [boss.id] }, boss), false);
  assert.equal(showsEncounter(sewer, { ...discovered, combat: null }, boss), true);
});

test('los civiles del distrito son humanos y el ambiente cambia de zona sin oscilar en el límite', () => {
  for (const npc of map('cazal-streets').npcs) {
    const config = cazalCivilians[npc.preset] ?? characterPresets[npc.preset];
    assert.match(config?.body ?? '', /^humanoid_(fe)?male$/, npc.id);
  }
  const sample = (x, z, previous) => urbanAmbience('cazal-streets', { x, z }, previous);
  assert.equal(sample(0, -18), 'market');
  assert.equal(sample(7.5, -18, 'market'), 'market');
  assert.equal(sample(9, -18, 'market'), 'alley');
  assert.equal(sample(9, -9.5, 'alley'), 'alley');
  assert.equal(sample(9, -8), null);
  assert.equal(urbanAmbience('cazal-sewers', { x: 0, z: -18 }, 'market'), null);
});

test('el callejón de las tuberías y el cofre se distingue de la avenida contigua', () => {
  const street = map('cazal-streets');
  const chest = street.interactions.find(item => item.id === 'cofre-callejon');
  assert.equal(urbanAmbience(street.id, chest), 'alley');
  assert.equal(urbanAmbience(street.id, { x: 3, z: -4 }), 'alley');
  assert.equal(urbanAmbience(street.id, { x: 3, z: -3.25 }, 'alley'), 'alley');
  assert.equal(urbanAmbience(street.id, { x: 3, z: -2.8 }, 'alley'), null);
  assert.equal(urbanAmbience(street.id, { x: 0, z: -4 }), null);
});
