import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaignExploration} from '../../js/engine/campaign-exploration.mjs';
import {createRoomService} from '../../js/multiplayer/room-service.mjs';
import {scenarioMaps} from '../../server/scenario-maps.mjs';
import {createMemorySession} from '../../server/session-factory.mjs';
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
