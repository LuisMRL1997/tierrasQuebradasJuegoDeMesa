import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaignExploration} from '../../js/engine/campaign-exploration.mjs';
import {createRoomService} from '../../js/multiplayer/room-service.mjs';
import {scenarioMaps} from '../../server/scenario-maps.mjs';
import {createMemorySession, recoverableSessions} from '../../server/session-factory.mjs';
import {table} from '../helpers/campaign-room.mjs';

test('el servidor no admite saltar a un hueco libre al que no se puede llegar andando', () => {
  const office = scenarioMaps()['alveric-office'];
  const game = {party: [{name: 'Ada'}]};
  createCampaignExploration({maps: {'alveric-office': office}}).create(game);
  const [start] = game.exploration.participants;
  const cell = {x: start.x > 0 ? start.x - 2 : start.x + 2, z: start.z};
  const wall = (id, x, z, width, depth) => ({id, x, z, width, depth});
  const sealed = {...office, objects: [], npcs: [], colliders: [
    wall('norte', cell.x, cell.z - 0.6, 1.4, 0.2), wall('sur', cell.x, cell.z + 0.6, 1.4, 0.2),
    wall('oeste', cell.x - 0.6, cell.z, 0.2, 1.4), wall('este', cell.x + 0.6, cell.z, 0.2, 1.4)
  ]};
  const exploration = createCampaignExploration({maps: {'alveric-office': sealed}});
  const before = game.exploration;
  assert.equal(exploration.place(game, 'p1', {...cell, rotation: 0}), 'INVALID_TARGET');
  assert.equal(game.exploration, before);
  assert.equal(exploration.place(game, 'p1', {x: cell.x, z: cell.z + 1.2, rotation: 0}), null);
});

test('el servidor admite un paseo continuo que se cuela por huecos más estrechos que la rejilla', () => {
  const exploration = createCampaignExploration({maps: scenarioMaps()});
  const walks = [
    [{x: 4.412, z: -3.194}, {x: 5.614, z: -2.598}],
    [{x: 4.263, z: -3.79}, {x: 5.643, z: -2.558}],
    [{x: 2.453, z: -1.679}, {x: 5.648, z: -2.647}],
    [{x: -0.501, z: -0.121}, {x: 5.649, z: -2.644}]
  ];
  for (const [from, to] of walks.flatMap(walk => [walk, [walk[1], walk[0]]])) {
    const game = {party: [{name: 'Ada'}]};
    exploration.create(game);
    game.exploration = {...game.exploration, scenario: 'cazal-warehouse',
      participants: [{...game.exploration.participants[0], ...from}]};
    assert.equal(exploration.place(game, 'p1', {...to, rotation: 0}), null, JSON.stringify({from, to}));
  }
});

test('el combate cooperativo admite la dirección que la barra envía aunque la acción no la use', () => {
  let id = 0;
  const service = createRoomService({createSession: createMemorySession(), makeId: kind => `${kind}${++id}`,
    makeSeed: () => 13});
  const room = table(service);
  room.toStreet();
  const ambush = scenarioMaps()['cazal-streets'].interactions.find(item => item.kind === 'encounter' && item.encounter);
  assert.equal(room.interact(1, ambush.id).accepted, true);
  const {actorId, game} = room.snapshot();
  const player = Number(actorId.slice(1)) + 1;
  const me = game.party.find(unit => unit.id === actorId);
  const move = choices => Array.from({length: 100}, (unused, i) => ({x: i % 10, y: Math.floor(i / 10)}))
    .filter(cell => Math.abs(cell.x - me.x) + Math.abs(cell.y - me.y) === 1)
    .map(target => room.act(player, {kind: 'act', action: 'move', target, choices}));
  for (const acDirection of [[0, 0], [2, 0], [1], 'norte']) {
    assert.ok(move({acDirection}).every(result => result.error === 'INVALID_COMMAND'));
  }
  assert.ok(move({acDirection: [1, 0]}).some(result => result.accepted));
});

test('cerrar una campaña descarta su partida del registro guardado', () => {
  const rulesVersion = 'a'.repeat(40);
  const options = {...recoverableSessions({rulesVersion}), makeSeed: () => 13};
  let id = 0;
  const makeId = kind => `${kind}${++id}`;
  const service = createRoomService({...options, makeId});
  const room = table(service);
  room.toStreet();
  const open = JSON.stringify(service.checkpoint()).length;
  const closed = room.send('s1', 'room.close');
  assert.equal(closed.accepted, true);
  assert.equal(closed.snapshot.game, null);
  const saved = JSON.parse(JSON.stringify(service.checkpoint()));
  assert.equal(saved.rooms[0].room.game.state, null);
  assert.equal(saved.rooms[0].receipts.length, 1);
  assert.ok(JSON.stringify(saved).length < open / 4);
  const restored = createRoomService({...options, makeId, record: saved});
  assert.equal(restored.snapshot('s2', room.roomId()).snapshot.status, 'closed');
  assert.deepEqual(restored.dispatch('s1', closed.command), service.dispatch('s1', closed.command));
});
