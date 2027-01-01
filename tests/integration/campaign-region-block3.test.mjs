import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecoverableRoomService, restoreRecoverableRoomService} from '../../server/room-checkpoint.mjs';
import {scenarioMaps} from '../../server/scenario-maps.mjs';
import {createCampaignCommandSession} from '../../js/engine/campaign-command-session.mjs';
import {grantQuestRewards, saleValue, sellItem, sellLoot, SOLD} from '../../js/campaign/rewards.mjs';
import {sellGear, toggleAccessory} from '../../js/campaign/unique-gear-actions.mjs';
import {assignLoot, unassignedLoot} from '../../js/campaign/spoils.mjs';
import {claimPage, searchPage} from '../../js/exploration/containers-page.mjs';
import {EXIT_FLAG, merchantStock, stocks} from '../../js/exploration/region-encounters.mjs';
import {mapSigns} from '../../js/exploration/quest-indicators.mjs';
import {parseState} from '../../js/exploration/state.mjs';
import {grantGear} from '../../js/systems/unique-gear.mjs';
import {table} from '../helpers/campaign-room.mjs';

const maps = scenarioMaps();
const options = {rulesVersion: 'test', makeSeed: () => 'semilla1'};
const interaction = (map, id) => [...maps[map].interactions, ...maps[map].transitions].find(item => item.id === id);
const hero = id => ({id, level: 1, inventory: {}, gear: {relics: []}, uniqueGear: []});
const solo = (...ids) => ({party: ids.map(hero), gold: 0, relicInventory: [], books: {}});

// Sesión compartida cuyas posiciones se pueden preparar antes de cada orden.
function session(players = 2, prepare = () => {}) {
  const service = createRecoverableRoomService(options);
  const room = table(service, players);
  const state = room.game();
  prepare(state);
  const session = createCampaignCommandSession({random: () => 0.5, maps, restored: {state, revision: 1}});
  const act = (player, intent) => session.dispatch({type: 'game.campaign', actorId: `p${player - 1}`, intent});
  const game = () => session.snapshot();
  const me = player => game().exploration.participants[player - 1];
  const scene = player => me(player).scenario ?? game().exploration.scenario;
  const use = (player, target, kind = 'interact') => {
    const item = interaction(scene(player), target);
    return act(player, {kind, x: item.x, z: item.z, rotation: 0, target});
  };
  return {act, use, game, me, scene, restore: () => createCampaignCommandSession({
    random: () => 0.1, maps, restored: {state: game(), revision: 1}
  })};
}

// Coloca a cada jugador junto a un elemento de un mapa.
const stand = places => state => places.forEach(([map, id], index) => {
  const item = interaction(map, id);
  Object.assign(state.exploration.participants[index], {scenario: map, x: item.x, z: item.z});
});

test('en solitario el contenedor se registra una vez y el objeto espera a quien lo reciba', () => {
  const game = solo('p0', 'p1');
  const item = interaction('cazal-streets', 'basurero-1');
  const found = searchPage(game, {key: 'cazal-streets/basurero-1', type: 'dumpster', item}, () => 0);
  assert.deepEqual(found.options.map(option => option.hero), ['p0', 'p1']);
  claimPage(game, 'cazal-streets/basurero-1', item, 'p1');
  const again = searchPage(game, {key: 'cazal-streets/basurero-1', type: 'dumpster', item}, () => 0.9);
  assert.match(again.text, /Ya registrado/);
  assert.equal(again.options.length, 0);
  claimPage(game, 'cazal-streets/basurero-1', item, 'p0');
  assert.equal(Object.values(game.party[0].inventory).length, 0);
  assert.equal(Object.values(game.party[1].inventory)[0], 1);
  const lone = solo('p0');
  assert.equal(searchPage(lone, {key: 'k', type: 'dumpster', item}, () => 0).options.length, 0);
  assert.equal(Object.values(lone.party[0].inventory)[0], 1);
  const coins = solo('p0', 'p1');
  searchPage(coins, {key: 'k', type: 'dumpster', item}, () => 0.999);
  assert.ok(coins.gold > 0);
});

test('online solo el primero obtiene el contenido, desde cualquier sitio y sin duplicarlo al recuperar', () => {
  const room = session(2, stand([['cazal-streets', 'basurero-1'], ['cazal-streets', 'basurero-1']]));
  const total = () => JSON.stringify([room.game().wallets, room.game().party.map(unit => unit.inventory)]);
  const before = room.game().wallets;
  assert.equal(room.use(2, 'basurero-1', 'search').ok, true);
  const record = room.game().containers['cazal-streets/basurero-1'];
  assert.equal(record.searcher, 'p1');
  assert.equal(room.game().wallets.p0, before.p0);
  const after = total();
  assert.equal(room.use(1, 'basurero-1', 'search').ok, true);
  assert.match(room.game().exploration.talks.p1.page.text, /Ya registrado/);
  assert.equal(total(), after);
  assert.ok(mapSigns(room.game().exploration, maps['cazal-streets']).some(sign => sign.kind === 'searched'));
  const restored = room.restore();
  assert.deepEqual(restored.snapshot().containers, room.game().containers);
});

test('cada puesto solo vende lo suyo', () => {
  const stall = id => merchantStock('cazal-streets', id);
  assert.equal(stocks(stall('mercader-alimentos'), {kind: 'item', key: 'bread'}), true);
  assert.equal(stocks(stall('mercader-alimentos'), {kind: 'item', key: 'potion'}), false);
  assert.equal(stocks(stall('mercader-arrojadizas'), {kind: 'bag', key: 'knife'}), true);
  assert.equal(stocks(stall('mercader-reliquias'), {kind: 'armor', key: '1'}), false);
  const room = session(1, stand([['cazal-streets', 'mercader-alimentos']]));
  const {x, z} = room.me(1);
  room.act(1, {kind: 'move', x, z, rotation: 0});
  const buy = key => room.act(1, {kind: 'manage', op: 'buy', args: ['item', key]});
  assert.equal(buy('potion').ok, false);
  const game = sellable();
  assert.equal(sellItem(game, 'p0', 'bread'), true);
  assert.equal(sellItem(game, 'p0', 'bread'), false);
  assert.ok(game.gold > 0);
});

function sellable() {
  const game = solo('p0');
  game.party[0].inventory.bread = 1;
  return game;
}

test('las misiones entregadas pagan su recompensa una sola vez y se puede vender', () => {
  const game = solo('p0', 'p1');
  const quests = {'serpientes-alcantarillas': 'done', 'limpieza-ciudad': 'done'};
  assert.equal(grantQuestRewards(game, {quests}), true);
  assert.equal(grantQuestRewards(game, {quests}), false);
  const [dagger, book] = unassignedLoot(game);
  assert.equal(dagger.category, 'gear');
  assert.equal(book.key, 'endurance');
  assert.equal(assignLoot(game, book.id, 'p1'), true);
  assert.equal(game.party[1].books.endurance, 1);
  assert.equal(sellLoot(game, dagger.id), true);
  assert.equal(sellLoot(game, dagger.id), false);
  assert.equal(dagger.owner, SOLD);
  assert.equal(game.gold, saleValue(dagger));
});

test('guantes y botas se quitan, se ponen y se venden', () => {
  const game = solo('p0');
  const [unit] = game.party;
  grantGear(unit, 'accessory:crocodileGloves');
  assert.equal(Object.values(unit.gear).includes('crocodileGloves'), true);
  assert.equal(toggleAccessory(game, 'p0', 'crocodileGloves'), true);
  assert.equal(Object.values(unit.gear).includes('crocodileGloves'), false);
  assert.equal(sellGear(game, 'p0', 'accessory:crocodileGloves'), true);
  assert.equal(sellGear(game, 'p0', 'accessory:crocodileGloves'), false);
});

test('cada jugador explora su subzona y señala sin mover a los demás', () => {
  const room = session(2, stand([['cazal-streets', 'boca-alcantarilla'], ['cazal-streets', 'basurero-1']]));
  const other = room.me(2);
  assert.equal(room.use(1, 'boca-alcantarilla').ok, true);
  assert.equal(room.scene(1), 'cazal-sewers');
  assert.deepEqual(room.me(2), other);
  const {x, z} = room.me(1);
  assert.equal(room.act(1, {kind: 'ping', x, z, rotation: 0}).ok, true);
  assert.equal(room.game().exploration.pings.p1.scenario, 'cazal-sewers');
  assert.ok(mapSigns(room.game().exploration, maps['cazal-sewers']).some(sign => sign.kind === 'ping'));
  assert.ok(!mapSigns(room.game().exploration, maps['cazal-streets']).some(sign => sign.kind === 'ping'));
  assert.doesNotThrow(() => parseState(JSON.stringify(room.game().exploration)));
});

test('quien activa una zona reúne a todos en un único combate que no avanza capítulos', () => {
  const room = session(2, stand([['cazal-streets', 'ratas-basurero'], ['cazal-sewers', 'cocodrilo']]));
  assert.equal(room.scene(2), 'cazal-sewers');
  const stage = room.game().stage;
  const {x, z} = room.me(1);
  assert.equal(room.act(1, {kind: 'move', x, z, rotation: 0}).ok, true);
  const game = room.game();
  assert.equal(game.phase, 'battle');
  assert.equal(game.stage, stage);
  assert.equal(game.exploration.combat.encounter, 'ratas-basurero');
  assert.equal(game.exploration.combat.returnTo.length, 2);
  assert.ok(game.exploration.participants.every(item => item.scenario === undefined));
  assert.equal(room.use(2, 'ratas-basurero').code, 'INVALID_PHASE');
});

test('la salida de la región exige reunir al grupo y no exige misiones', () => {
  const apart = session(2, stand([['cazal-streets', 'salida-region'], ['cazal-streets', 'basurero-4']]));
  assert.equal(apart.use(1, 'salida-region').ok, true);
  assert.match(apart.game().exploration.talks.p1.page.text, /Falta por llegar: H2/);
  assert.equal(apart.game().exploration.flags.includes(EXIT_FLAG), false);
  const together = session(2, stand([['cazal-streets', 'salida-region'], ['cazal-streets', 'salida-region']]));
  assert.equal(together.use(1, 'salida-region').ok, true);
  assert.ok(together.game().exploration.flags.includes(EXIT_FLAG));
  assert.ok(together.game().exploration.talks.p2);
  assert.match(together.game().exploration.talks.p2.page.text, /siguiente barrio de Cazal/);
});

test('online se entrega la misión en el diálogo, se compra y el voto de venta reparte el dinero', () => {
  const room = session(2, state => {
    stand([['cazal-streets', 'vecino-serpientes'], ['cazal-streets', 'mercader-alimentos']])(state);
    state.exploration.quests['serpientes-alcantarillas'] = 'accepted';
    state.exploration.encounters.push('serpientes');
    state.wallets = {p0: 50, p1: 50};
    Object.assign(state.exploration.participants[0], {z: state.exploration.participants[0].z + 0.8});
  });
  const {x, z} = room.me(2);
  room.act(2, {kind: 'move', x, z, rotation: 0});
  assert.equal(room.act(2, {kind: 'manage', op: 'buy', args: ['item', 'bread']}).ok, true);
  assert.ok(room.game().wallets.p1 < 50);
  // El vecino ocupa su sitio: se le habla desde delante.
  const vecino = interaction('cazal-streets', 'vecino-serpientes');
  const talk = {kind: 'interact', x: vecino.x, z: vecino.z + 0.8, rotation: 0, target: vecino.id};
  assert.equal(room.act(1, talk).ok, true);
  const {options: choices} = room.game().exploration.talks.p1.page;
  const option = choices.findIndex(choice => choice.text === 'Ya no queda ninguna serpiente.');
  assert.equal(room.act(1, {kind: 'choose', option}).ok, true);
  const [dagger] = unassignedLoot(room.game());
  assert.equal(dagger.category, 'gear');
  const before = room.game().wallets;
  const vote = player => room.act(player, {kind: 'manage', op: 'lootVote', args: [dagger.id, 'sell']});
  assert.equal(vote(1).ok, true);
  assert.equal(unassignedLoot(room.game()).length, 1);
  assert.equal(vote(2).ok, true);
  assert.equal(unassignedLoot(room.game()).length, 0);
  const share = Math.floor(saleValue(dagger) / 2);
  assert.deepEqual(room.game().wallets, {p0: before.p0 + share, p1: before.p1 + share});
  assert.equal(vote(1).ok, false);
});

// Gana el combate en curso dejando sin vida a los enemigos, por el camino normal del motor.
function win(state) {
  const restored = {state: structuredClone(state), revision: 1};
  for (const enemy of restored.state.enemies) enemy.hp = 0;
  const next = createCampaignCommandSession({random: () => 0.5, maps, restored});
  const actorId = next.status().actorId;
  assert.equal(next.dispatch({type: 'game.campaign', actorId, intent: {kind: 'endTurn'}}).ok, true);
  return next.snapshot();
}

for (const [map, zone, category] of [
  ['cazal-mafia-house', 'mafioso', 'book'], ['cazal-sewers', 'cocodrilo', 'gear'], ['cazal-streets', 'ratas-basurero', 'relic']
]) {
  test(`vencer «${zone}» entrega su botín una vez y no se repite`, () => {
    const room = session(2, stand([[map, zone], [map, zone]]));
    if (zone === 'ratas-basurero') {
      const {x, z} = room.me(1);
      room.act(1, {kind: 'move', x, z, rotation: 0});
    } else {
      // Los jefes se retan a propósito; los ocultos se descubren al acercarse.
      const {x, z} = room.me(1);
      room.act(1, {kind: 'move', x, z, rotation: 0});
      assert.equal(room.game().phase !== 'battle', true);
      assert.equal(room.use(1, zone).ok, true);
    }
    assert.equal(room.game().phase, 'battle');
    const after = win(room.game());
    assert.notEqual(after.phase, 'battle');
    assert.ok(after.exploration.encounters.includes(zone));
    assert.equal(unassignedLoot(after).filter(item => item.category === category).length, 1);
    const again = session(2, state => Object.assign(state, structuredClone(after)));
    const item = interaction(map, zone);
    assert.equal(again.act(1, {kind: 'interact', x: item.x, z: item.z, rotation: 0, target: zone}).ok, false);
    assert.equal(Object.keys(again.game().spoils).length, Object.keys(after.spoils).length);
  });
}

test('un combate de región interrumpido se recupera con la misma composición', () => {
  const service = createRecoverableRoomService(options);
  const room = table(service);
  room.toStreet();
  const item = interaction('cazal-streets', 'malandros-sur');
  assert.equal(room.act(1, {kind: 'move', x: item.x, z: item.z, rotation: 0}).accepted, true);
  assert.equal(room.game().phase, 'battle');
  const restored = restoreRecoverableRoomService(JSON.parse(JSON.stringify(service.checkpoint())), options);
  assert.deepEqual(restored.snapshot('s2', room.roomId()).snapshot.game.enemies, room.game().enemies);
});
