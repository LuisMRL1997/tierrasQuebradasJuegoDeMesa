import assert from 'node:assert/strict';
import test from 'node:test';
import { claimContainerItem, searchContainer, validContainers } from '../../js/campaign/containers.mjs';
import { grantQuestRewards } from '../../js/campaign/rewards.mjs';
import { assignLoot, collectSpoils } from '../../js/campaign/spoils.mjs';
import { REL } from '../../js/data/relics.mjs';
import { prepareEncounter } from '../../js/exploration/encounter.mjs';
import { knownScenarios, mapPlaces } from '../../js/exploration/map-knowledge.mjs';
import { findPath } from '../../js/exploration/path.mjs';
import { questReady } from '../../js/exploration/quest-progress.mjs';
import { revealNearby } from '../../js/exploration/spatial-discovery.mjs';
import { createState, parseState } from '../../js/exploration/state.mjs';
import { discover, nearest, open, pass, visible } from '../../js/exploration/story.mjs';
import { createWalker } from '../../js/scenarios3d/collision.mjs';
import { createBaryonFamiliars } from '../../js/systems/baryon-familiars.mjs';
import { createBaryonRules } from '../../js/systems/baryon-rules.mjs';
import { grantEncounterLoot } from '../../js/systems/encounter-loot.mjs';
import { buildEncounter } from '../../js/systems/encounter-scaling.mjs';
import { callBurrowRat, summonCrownRats } from '../../js/systems/rat-summons.mjs';
import { scenarioMaps } from '../../server/scenario-maps.mjs';

const maps = scenarioMaps();
const city = maps['cazal-streets'];
const caves = maps['cazal-rat-caves'];
const interaction = (map, id) => map.interactions.find(entry => entry.id === id);
const heroes = size => Array.from({ length: size }, (_, index) => ({ id: 'p' + index, level: 3 }));

test('el derrumbe es un acceso oculto que se recuerda al atravesarlo; la cueva no se revela entera', () => {
  const state = createState(city.id);
  const entry = city.transitions.find(door => door.id === 'derrumbe-cuevas');
  assert.equal(entry.hidden, true);
  assert.equal(entry.target, caves.id);
  const near = revealNearby(state, city, entry);
  assert.ok(!knownScenarios(near, city.id).includes(caves.id));
  assert.ok(!mapPlaces(near, city).some(point => point.id === entry.id));
  const crossed = pass(near, city, entry);
  assert.equal(crossed.allowed, true);
  assert.ok(mapPlaces(parseState(JSON.stringify(crossed.state)), city).some(point => point.id === entry.id));
  const entrance = caves.spawns.find(spawn => spawn.id === entry.spawn);
  const underground = revealNearby(createState(caves.id), caves, entrance);
  const boss = interaction(caves, 'principe-rata');
  const chest = interaction(caves, 'cofre-grieta');
  assert.equal(visible(underground, caves, boss), false);
  assert.equal(visible(underground, caves, chest), false);
  assert.equal(visible(discover(underground, caves, chest).state, caves, chest), false);
  assert.ok(!mapPlaces(underground, caves).some(point => point.id === boss.id || point.id === chest.id));
  const walker = createWalker(caves);
  for (const goal of [...caves.interactions, ...caves.transitions]) {
    assert.equal(walker.free(goal.x, goal.z), true, goal.id);
    const end = findPath(caves, walker, entrance, goal).at(-1);
    assert.ok(end && Math.hypot(end.x - goal.x, end.z - goal.z) < goal.radius, goal.id);
  }
});

test('las ratas y el Príncipe conservan sus estadísticas y despliegan grupos de uno a cuatro', () => {
  for (let size = 1; size <= 4; size++) {
    const party = heroes(size);
    const roster = buildEncounter('ratPrince', party);
    assert.equal(roster.roster.length, 2 + size);
    const [boss, ...rats] = roster.roster;
    assert.deepEqual([boss.foeKind, boss.hp, boss.dmg, boss.armor, boss.armorDur], ['ratPrince', 5, 3, 1, 3]);
    assert.ok(rats.every(rat => rat.foeKind === 'rat' && rat.hp === 3 && rat.dmg === 1 && rat.mobility50 === 2));
    assert.equal(roster.reward.xp, 75);
    const state = createState(caves.id);
    for (const id of ['ratas-tunel', 'ratas-bifurcacion', 'ratas-raices', 'principe-rata']) {
      const target = interaction(caves, id);
      state.participants = party.map(({ id }) => ({ id, x: target.x, z: target.z, connected: true }));
      const { encounter, plan } = prepareEncounter(caves, state, id, party);
      assert.equal(plan.enemies.length, encounter.roster.length);
      if (id !== 'principe-rata') {
        assert.equal(encounter.reward.loot, null);
        assert.ok(encounter.reward.coins > 0 && encounter.reward.xp >= 10 && encounter.reward.xp <= 15);
      }
    }
  }
});

test('la llamada ocurre cada cinco turnos propios sin repetir tras recargar ni aparecer en una casilla ocupada', () => {
  let state = { enemies: [{ id: 'e0', foeKind: 'ratPrince', x: 0, y: 0 }] };
  const log = [];
  const call = free => callBurrowRat(state, state.enemies[0], free, line => log.push(line));
  const free = (x, y) => x === 0 && y === 1 && !state.enemies.some(unit => unit.x === x && unit.y === y);
  for (let round = 1; round < 5; round++) {
    state.round = round;
    assert.equal(call(free), false);
    assert.equal(call(free), false);
  }
  state.round = 5;
  assert.equal(call(free), true);
  const rat = state.enemies[1];
  assert.deepEqual([rat.x, rat.y, rat.hp, rat.dmg, rat.mobility50, rat.owner57], [0, 1, 3, 1, 2, 'e0']);
  state = structuredClone(state);
  assert.equal(call(() => true), false);
  for (let round = 6; round <= 10; round++) {
    state.round = round;
    assert.equal(call(() => false), false);
  }
  assert.equal(call(() => true), false);
  assert.equal(state.enemies.length, 2);
  assert.equal(log.length, 1);
});

test('la corona invoca solo una rata junto al portador por combate', () => {
  assert.deepEqual(REL.ratPrinceCrown.attrs, { 1: 1 });
  const player = { id: 'p0', x: 0, y: 0, hp: 3, gear: { relics: ['r1'] } };
  const state = { encounterId: 1, party: [player], fam: [], relicInventory: [{ id: 'r1', key: 'ratPrinceCrown' }] };
  const free = (x, y) => x === 1 && y === 0;
  summonCrownRats(state, free, () => {});
  assert.deepEqual(state.fam.map(rat => [rat.owner, rat.x, rat.y, rat.hp, rat.dmg, rat.mobility50]), [['p0', 1, 0, 3, 1, 2]]);
  const restored = structuredClone(state);
  summonCrownRats(restored, free, () => {});
  assert.equal(restored.fam.length, 1);
  restored.encounterId++;
  restored.fam = [];
  summonCrownRats(restored, () => false, () => {});
  assert.deepEqual(restored.fam, []);
  summonCrownRats(restored, free, () => {});
  assert.deepEqual(restored.fam, []);
});

test('la rata de la Corona no se reemplaza al invocar ni consume Voluntad del Conjurador', () => {
  const player = { id: 'p0', cls: 'conjurador', x: 0, y: 0, hp: 3, fv: 1, gear: { relics: ['r1'] } };
  const state = {
    phase: 'battle', encounterId: 1, party: [player], fam: [],
    relicInventory: [{ id: 'r1', key: 'ratPrinceCrown' }]
  };
  const context = {
    state, alive: unit => unit.hp > 0, log() {}, rank: () => 1, conjMastery: () => 0,
    CJ_ITEMS: {}, CJ_SPEC: { earth: { familiar: 'Guardían', hp: 4, dmg: 1, move: 2, range: 1 } }
  };
  summonCrownRats(state, (x, y) => x === 1 && y === 0, context.log);
  const [rat] = state.fam;
  const { prevAdvancedCJLayer } = createBaryonRules(context);
  prevAdvancedCJLayer(assert.fail)(player, 'familiar_earth', null, 0, 1);
  assert.equal(state.fam[0], rat);
  const familiar = state.fam[1];
  const rules = createBaryonFamiliars(context);
  assert.deepEqual(rules.conjMaintenanceUnits(player), [familiar]);
  assert.equal(rules.stormMaintainLayer(assert.fail)(player), 0);
  assert.equal(rules.maintainConjurations(player), 0);
  player.fv = 0;
  assert.equal(rules.maintainConjurations(player), 1);
  assert.equal(familiar.hp, 0);
  assert.equal(rat.hp, 3);
});

test('una victoria del Príncipe garantiza una pieza y el cofre entrega un solo manual personal', () => {
  const keys = ['ratPrinceCrown', 'accessory:burrowGloves', 'accessory:burrowBoots', 'accessory:boneClaws'];
  for (const [index, key] of keys.entries()) {
    const state = { party: heroes(2), gold: 0, relicInventory: [], encounterReward: buildEncounter('ratPrince', heroes(2)).reward };
    grantEncounterLoot(state, 1, () => (index + 0.1) / keys.length);
    grantEncounterLoot(state, 1, () => 0);
    collectSpoils(state, { encounterId: 1, goldBefore: 0 });
    assert.deepEqual(state.spoils[1].loot.map(item => item.key), [key]);
    assert.equal(assignLoot(state, '1:0', 'p1'), true);
    assert.equal(assignLoot(state, '1:0', 'p0'), false);
  }
  const chest = { id: 'cofre-grieta', type: 'caveManual' };
  const online = { party: heroes(2) };
  assert.equal(searchContainer(online, { ...chest, searcher: 'p1' }, () => 0).ok, true);
  assert.equal(online.party[0].books, undefined);
  assert.deepEqual(online.party[1].books, { intellect: 1 });
  assert.equal(validContainers(online.containers), true);
  assert.equal(searchContainer(structuredClone(online), { ...chest, searcher: 'p0' }, () => 0).ok, false);
  assert.equal(claimContainerItem(online, chest.id, 'p0'), false);
  const solo = { party: heroes(2) };
  assert.equal(searchContainer(solo, chest, () => 0).record.owner, null);
  assert.equal(claimContainerItem(solo, chest.id, 'p1'), true);
  assert.deepEqual(solo.party[1].books, { intellect: 1 });
});

test('El precio del silencio reconoce al jefe derrotado antes del encargo y paga monedas una sola vez', () => {
  const id = 'precio-del-silencio';
  const game = { party: heroes(2), gold: 0, exploration: createState(city.id) };
  const story = game.exploration;
  story.encounters.push('mafioso');
  story.quests[id] = 'accepted';
  assert.equal(questReady(story, id), false);
  story.flags.push('cuentas-extorsion');
  assert.equal(questReady(story, id), true);
  story.quests[id] = 'done';
  assert.equal(grantQuestRewards(game), true);
  assert.equal(grantQuestRewards(game), false);
  assert.equal(game.gold, 14);
  assert.deepEqual(game.spoils['quest:' + id].loot, []);
  assert.equal(buildEncounter('mobsterBoss', heroes(2)).reward.loot, 'mobsterLedger');
});

test('releer el libro de cuentas recupera la pista en una partida anterior al encargo', () => {
  const map = maps['cazal-mafia-house'];
  const ledger = interaction(map, 'libro-de-cuentas');
  const state = parseState(JSON.stringify({
    ...createState(map.id), used: [`${map.id}/${ledger.id}`],
    quests: { 'precio-del-silencio': 'accepted' }, encounters: ['mafioso']
  }));
  assert.equal(questReady(state, 'precio-del-silencio'), false);
  const reread = open(state, map, ledger).state;
  assert.equal(questReady(reread, 'precio-del-silencio'), true);
  assert.deepEqual(open(reread, map, ledger).state, reread);
});

test('el registro de las alcantarillas y el atajo se pueden accionar por separado', () => {
  const map = maps['cazal-sewers'];
  const cache = interaction(map, 'registro-compuerta');
  const exit = map.transitions.find(door => door.id === 'paso-mantenimiento');
  const state = discover(createState(map.id), map, cache).state;
  assert.equal(nearest(state, map, cache).item, cache);
  assert.equal(pass(state, map, exit).allowed, false);
  const searched = { ...state, flags: ['registrado-registro-compuerta'] };
  const walker = createWalker(map);
  assert.equal(walker.free(exit.x, exit.z), true);
  const path = findPath(map, walker, cache, exit);
  assert.equal(nearest(searched, map, path.at(-1)).item, exit);
  assert.equal(pass(searched, map, exit).allowed, true);
  assert.equal(nearest(searched, map, cache).item, cache);
});
