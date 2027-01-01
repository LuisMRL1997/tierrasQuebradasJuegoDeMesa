import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapUnit } from '../../js/combat3d/unit-mapper.mjs';
import { ENCOUNTERS } from '../../js/data/encounter-scaling.mjs';
import { LOOT_TABLES, CONTAINER_TYPES } from '../../js/data/loot-tables.mjs';
import { QUESTS } from '../../js/data/quests.mjs';
import { CAZAL_REGION } from '../../js/data/regions/cazal.mjs';
import { REGION_FOES } from '../../js/data/region-foes.mjs';
import { applyEffects, meets } from '../../js/exploration/conditions.mjs';
import { planDeployment } from '../../js/exploration/deployment.mjs';
import { questProgress, questReady } from '../../js/exploration/quest-progress.mjs';
import { mapSigns, npcIndicator } from '../../js/exploration/quest-indicators.mjs';
import { createState } from '../../js/exploration/state.mjs';
import { available, choose, open, pass } from '../../js/exploration/story.mjs';
import { combatIssues, withRegion } from '../../js/scenarios3d/battle-region.mjs';
import { createWalker, terrainAt } from '../../js/scenarios3d/collision.mjs';
import { validateMap } from '../../js/scenarios3d/schema.mjs';

const read = file => JSON.parse(readFileSync(new URL(`../../assets/scenarios/${file}.json`, import.meta.url), 'utf8'));
const registry = read('registry');
const maps = Object.fromEntries(Object.values(CAZAL_REGION.subzones).map(id => [id, validateMap(read(id))]));
const interaction = (map, id) => maps[map].interactions.find(item => item.id === id);
const city = maps['cazal-streets'];
const fresh = () => createState('cazal-streets');
const signOf = (state, id) => npcIndicator(state, city, city.npcs.find(npc => npc.id === id));

test('las subzonas están registradas, enlazadas entre sí y la escuela queda fuera', () => {
  for (const [id, map] of Object.entries(maps)) {
    assert.ok(registry.maps[id], id);
    for (const link of map.transitions.filter(item => item.target)) {
      assert.ok(maps[link.target].spawns.some(spawn => spawn.id === link.spawn), `${id}: ${link.id}`);
    }
  }
  assert.equal(registry.campaigns.cazal.start, CAZAL_REGION.start);
  for (const target of ['cazal-sewers', 'cazal-mafia-house', 'alveric-office']) {
    assert.ok(city.transitions.some(item => item.target === target), target);
  }
  assert.match(interaction('alveric-office', 'hablar-alveric').text, /Choco.*escuela/);
});

test('la salida de la región está apartada de la oficina y no pide contenido opcional', () => {
  const exit = city.transitions.find(item => item.id === CAZAL_REGION.exit.transition);
  const office = city.transitions.find(item => item.target === 'alveric-office');
  assert.equal(exit.target, undefined);
  assert.equal(exit.requires, undefined);
  assert.match(exit.lockedText, /otro barrio de Cazal/);
  assert.ok(Math.hypot(exit.x - office.x, exit.z - office.z) > 25);
  assert.equal(pass(fresh(), city, exit).allowed, true);
});

test('el accidente y el puente cortan el paso directo', () => {
  const walker = createWalker(city);
  for (let z = -3; z <= 3; z += 0.5) {
    assert.equal(walker.free(16, z), false, `accidente ${z}`);
    assert.equal(walker.free(-26, z), false, `puente ${z}`);
  }
});

test('la avenida tiene aceras continuas y los cortes conservan pasos dentro del distrito', () => {
  const walker = createWalker(city);
  for (const x of [-31, -12, -6, 0, 6, 12, 31]) {
    for (const z of [-3, 3]) assert.equal(terrainAt(city, x, z).type, 'pavement');
    assert.equal(terrainAt(city, x, 0).type, 'cobble');
  }
  assert.ok(walker.move({ x: 14, z: 8 }, 4, 0).x > 17);
  assert.ok(walker.move({ x: -23, z: -8.5 }, -3, 0).x < -25);
  assert.ok(walker.move({ x: -29, z: -8.5 }, -1.8, 0).x < -30.7);
  assert.equal(walker.free(-32.1, -8.5), false);
});

test('las definiciones de la región apuntan a contenido que existe', () => {
  for (const id of CAZAL_REGION.quests) {
    const { giver } = QUESTS[id];
    assert.ok(maps[giver.map].npcs.some(npc => npc.id === giver.npc), id);
  }
  assert.deepEqual(CAZAL_REGION.merchants.map(item => item.sells), ['throwables', 'food', 'potions', 'relics']);
  for (const { npc, stock } of CAZAL_REGION.merchants) {
    assert.equal(interaction('cazal-streets', npc).kind, 'merchant');
    assert.ok(stock.length);
  }
  for (const [list, kind] of [[CAZAL_REGION.trash.interactions, 'pickup'], [CAZAL_REGION.containers.interactions, 'examine']]) {
    for (const id of list) assert.equal(interaction('cazal-streets', id).kind, kind, id);
  }
  assert.equal(CAZAL_REGION.trash.interactions.length, 10);
  assert.equal(CAZAL_REGION.containers.interactions.length, 5);
  assert.equal(LOOT_TABLES[CONTAINER_TYPES[CAZAL_REGION.containers.type].table].region, CAZAL_REGION.id);
  for (const zone of CAZAL_REGION.encounters) {
    assert.ok(ENCOUNTERS[zone.encounter], zone.encounter);
    assert.equal(interaction(zone.map, zone.interaction).kind, 'encounter');
    assert.ok(maps[zone.map].combatRegions.some(region => region.id === zone.region), zone.region);
  }
});

test('cada zona de combate admite cuatro héroes y veinte enemigos', () => {
  for (const zone of CAZAL_REGION.encounters) {
    const map = maps[zone.map];
    const mark = interaction(zone.map, zone.interaction);
    const area = withRegion(map, zone.region);
    assert.deepEqual(combatIssues(area).filter(issue => issue.level === 'error'), [], zone.region);
    const participants = Array.from({ length: 4 }, (_, index) => ({ ref: `p${index}`, x: mark.x + index * 0.6, z: mark.z }));
    const plan = planDeployment(area, participants, 20);
    const cells = [...plan.enemies, ...plan.participants.map(unit => unit.cell)].map(cell => `${cell.column},${cell.row}`);
    assert.equal(plan.enemies.length, 20, zone.region);
    assert.equal(plan.participants.length, 4, zone.region);
    assert.equal(new Set(cells).size, 24, zone.region);
  }
});

test('la señal de una misión pasa de disponible a en curso, entregable y conversación', () => {
  const bagNpc = interaction('cazal-streets', 'barrendera');
  const pick = text => bagNpc.nodes[0].options.find(option => option.text === text);
  let state = fresh();
  assert.equal(signOf(state, 'barrendera'), 'talk');
  assert.equal(signOf(state, 'vagabundo'), 'talk');
  assert.equal(meets(state, pick('Las diez bolsas están recogidas.').requires), false);
  state = choose(state, bagNpc, pick('Recogeremos las bolsas.')).state;
  assert.equal(signOf(state, 'barrendera'), 'progress');
  for (const [index, id] of CAZAL_REGION.trash.interactions.entries()) {
    assert.equal(questReady(state, 'limpieza-ciudad'), false);
    assert.equal(questProgress(state, 'limpieza-ciudad').done, index);
    state = open(state, city, interaction('cazal-streets', id)).state;
    assert.equal(available(state, city, interaction('cazal-streets', id)), false);
  }
  assert.equal(signOf(state, 'barrendera'), 'ready');
  state = choose(state, bagNpc, pick('Las diez bolsas están recogidas.')).state;
  assert.equal(state.quests['limpieza-ciudad'], 'done');
  assert.equal(signOf(state, 'barrendera'), 'talk');
});

test('la misión de las serpientes se completa al despejar su nido, aunque fuera antes de aceptarla', () => {
  const cleared = { ...fresh(), encounters: ['serpientes'] };
  assert.equal(questReady(cleared, 'serpientes-alcantarillas'), false);
  assert.equal(signOf(cleared, 'vecino-serpientes'), 'talk');
  assert.equal(signOf(applyEffects(cleared, ['quest:serpientes-alcantarillas:accepted']), 'vecino-serpientes'), 'ready');
});

test('las bolsas recogidas desaparecen del mapa', () => {
  const bags = state => mapSigns(state, city).filter(sign => sign.kind === 'bag').length;
  assert.equal(bags(fresh()), 0);
  const accepted = applyEffects(fresh(), ['quest:limpieza-ciudad:accepted']);
  assert.equal(bags(accepted), 10);
  assert.equal(bags(open(accepted, city, interaction('cazal-streets', 'basura-1')).state), 9);
});

test('los enemigos de región se dibujan con modelos existentes', () => {
  for (const [key, foe] of Object.entries(REGION_FOES)) {
    const model = mapUnit({ id: key, name: foe.name, foeKind: key, x: 0, y: 0, hp: 3, max: 3 }, 'enemy');
    assert.notEqual(model.kind, 'provisional', key);
  }
});
