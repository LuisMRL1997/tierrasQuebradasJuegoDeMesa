import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRecoverableRoomService, restoreRecoverableRoomService} from '../../server/room-checkpoint.mjs';
import {scenarioMaps} from '../../server/scenario-maps.mjs';
import {createCampaignManage, shareCoins} from '../../js/engine/campaign-manage.mjs';
import {ITEMS} from '../../js/data/items.mjs';
import {freeSpot} from '../../js/exploration/path.mjs';
import {createWalker} from '../../js/scenarios3d/collision.mjs';
import {table} from '../helpers/campaign-room.mjs';

// Con esta semilla dos héroes ganan el acecho de la calle.
const options = {rulesVersion: 'test', makeSeed: () => 'semilla1'};

function victory() {
  const service = createRecoverableRoomService(options);
  const room = table(service);
  room.toStreet();
  room.interact(1, 'acecho');
  room.fight();
  assert.equal(room.game().phase, 'victory');
  return {service, room};
}

test('el grupo del E2E vence el acecho después de ceder el primer turno con el balance actual', () => {
  const builds = JSON.parse(readFileSync(new URL('../fixtures/multiplayer-e2e-heroes.json', import.meta.url), 'utf8'));
  const service = createRecoverableRoomService(options);
  const room = table(service, 2, (name, index) => {
    const cls = ['barbaro', 'conjurador'][index];
    return {name, cls, portrait: 1, weapon: 0, ...builds[cls]};
  });
  for (const hero of room.game().party) {
    assert.deepEqual(hero.attrs, builds[hero.cls].attrs);
    assert.deepEqual(hero.learned, builds[hero.cls].learned);
    assert.deepEqual(hero.talents, builds[hero.cls].talents);
  }
  room.toStreet();
  assert.equal(room.act(1, {kind: 'move', x: 3, z: 1.4, rotation: 0}).accepted, true);
  assert.equal(room.game().phase, 'battle');
  const first = Number(room.snapshot().actorId.slice(1)) + 1;
  assert.equal(room.act(first, {kind: 'endTurn'}).accepted, true);
  room.fight();
  assert.equal(room.game().phase, 'victory');
  assert.ok(room.game().enemies.every(enemy => enemy.hp === 0));
  assert.ok(room.game().party.some(hero => hero.hp > 0));
});

test('las monedas se reparten por jugador y el resto se descarta', () => {
  const game = {party: [{id: 'p0'}, {id: 'p1'}, {id: 'p2'}], gold: 20};
  shareCoins(game);
  assert.deepEqual([game.wallets, game.gold], [{p0: 6, p1: 6, p2: 6}, 0]);
  game.gold = 4;
  shareCoins(game);
  assert.deepEqual(game.wallets, {p0: 7, p1: 7, p2: 7});
});

test('el botín se adjudica cuando todos han votado y el voto sobrevive a la recuperación', () => {
  const {service, room} = victory();
  const [entry] = Object.values(room.game().spoils);
  const [item] = entry.loot;
  assert.equal(item.owner, null);
  assert.equal(room.game().gold, 0);
  assert.equal(room.manage(1, 'lootVote', item.id, 'p9').error, 'ILLEGAL_ACTION');
  assert.equal(room.manage(1, 'lootVote', item.id, 'p1').accepted, true);
  assert.equal(Object.values(room.game().spoils)[0].loot[0].owner, null);
  const restored = restoreRecoverableRoomService(JSON.parse(JSON.stringify(service.checkpoint())), options);
  assert.deepEqual(restored.snapshot('s2', room.roomId()).snapshot, service.snapshot('s2', room.roomId()).snapshot);
  assert.equal(room.manage(2, 'lootVote', item.id, 'p1').accepted, true);
  assert.equal(Object.values(room.game().spoils)[0].loot[0].owner, 'p1');
  assert.equal(room.manage(2, 'lootVote', item.id, 'p0').error, 'ILLEGAL_ACTION');
});

test('nadie gestiona la ficha de otro y las órdenes mal formadas se rechazan', () => {
  const room = table(createRecoverableRoomService(options));
  assert.equal(room.act(1, {kind: 'manage', op: 'talent', args: ['baIra']}, 'p1').error, 'NOT_YOUR_HERO');
  assert.equal(room.manage(1, 'gold', '99').error, 'INVALID_COMMAND');
  assert.equal(room.manage(1, 'talent').error, 'INVALID_COMMAND');
  assert.equal(room.manage(1, 'attribute', 'x').error, 'ILLEGAL_ACTION');
  assert.equal(room.manage(1, 'skill', 'noexiste', '1').error, 'ILLEGAL_ACTION');
});

test('comprar y descansar exigen estar en el sitio y pagan desde la bolsa propia', () => {
  const {room} = victory();
  const before = room.game().wallets;
  assert.equal(room.manage(1, 'rest').error, 'ILLEGAL_ACTION');
  const map = scenarioMaps()['cazal-streets'];
  const shop = map.interactions.find(item => item.kind === 'merchant');
  const walk = () => {
    const spot = freeSpot(map, createWalker(map), shop, []);
    return room.act(1, {kind: 'move', x: spot.x, z: spot.z, rotation: 0});
  };
  assert.equal(room.manage(1, 'buy', 'item', 'bandage').error, 'ILLEGAL_ACTION');
  assert.equal(walk().accepted, true);
  assert.equal(room.manage(1, 'buy', 'item', 'noexiste').error, 'ILLEGAL_ACTION');
  assert.equal(room.manage(1, 'buy', 'item', 'knife').error, 'ILLEGAL_ACTION');
  assert.equal(room.manage(1, 'buy', 'item', 'bread').accepted, true);
  const after = room.game();
  assert.ok(after.wallets.p0 < before.p0);
  assert.equal(after.wallets.p1, before.p1);
  assert.equal(after.gold, 0);
});

test('el rasgo de grupo se vota entre todos y el empate se sortea', () => {
  const game = {party: [{id: 'p0'}, {id: 'p1'}], traits: [], traitChoices: [{options: ['a', 'b', 'c']}]};
  const manage = createCampaignManage({domain: {}, random: () => 0.9, near: () => false});
  assert.equal(manage.apply(game, 'p0', 'traitVote', ['z']), 'ILLEGAL_ACTION');
  assert.equal(manage.apply(game, 'p0', 'traitVote', ['a']), null);
  assert.deepEqual(game.traits, []);
  assert.equal(manage.apply(game, 'p1', 'traitVote', ['b']), null);
  assert.deepEqual([game.traits, game.traitChoices, game.traitVotes], [['b'], [], {}]);
});

test('los consumibles en combate los usa solo quien tiene el turno y con claves conocidas', () => {
  const r = table(createRecoverableRoomService({rulesVersion: 't', makeSeed: () => 'semilla1'}));
  r.toStreet();
  r.interact(1, 'acecho');
  assert.equal(r.game().phase, 'battle');
  const actor = Number(r.snapshot().actorId.slice(1)) + 1;
  const other = actor === 1 ? 2 : 1;
  const before = r.game();
  assert.equal(r.act(other, {kind: 'item', key: 'knife'}, `p${other - 1}`).accepted, false);
  assert.equal(r.act(actor, {kind: 'item', key: 'no-existe'}).accepted, false);
  assert.equal(r.act(actor, {kind: 'conjItem', key: 'no-existe'}).accepted, false);
  assert.equal(r.act(actor, {kind: 'item', key: 'knife', extra: 1}).error, 'INVALID_COMMAND');
  assert.deepEqual(r.game(), before);
});

test('tras ganar en la calle, el grupo entra en el edificio y combate en el mismo interior', () => {
  const r = table(createRecoverableRoomService({rulesVersion: 't', makeSeed: () => 'semilla1'}));
  r.toStreet();
  r.interact(1, 'acecho');
  r.fight();
  assert.equal(r.game().phase, 'victory');
  r.interact(1, 'puerta-fabrica');
  assert.equal(r.game().exploration.participants[0].scenario, 'cazal-warehouse');
  assert.equal(r.act(1, {kind: 'move', x: 0, z: 1.5, rotation: 0}).accepted, true);
  assert.equal(r.game().phase, 'battle');
  assert.equal(r.game().exploration.scenario, 'cazal-warehouse');
  assert.equal(r.game().exploration.combat.encounter, 'banda-almacen');
});

test('cada jugador descarta y recupera en su propia ficha', () => {
  const {room} = victory();
  const discarded = () => room.game().party[0].discarded?.skills ?? [];
  assert.equal(room.manage(1, 'discard', 'skill', 'charge').accepted, true);
  assert.deepEqual(discarded(), ['charge']);
  assert.equal(room.manage(1, 'discard', 'skill', 'charge').accepted, true);
  assert.deepEqual(discarded(), []);
  assert.equal(room.manage(1, 'discard', 'skill', 'noexiste').error, 'ILLEGAL_ACTION');
  assert.equal(room.manage(1, 'discard', 'otro', 'charge').error, 'ILLEGAL_ACTION');
});
