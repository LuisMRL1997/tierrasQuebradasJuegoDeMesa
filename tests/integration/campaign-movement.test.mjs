import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaignExploration} from '../../js/engine/campaign-exploration.mjs';
import {scenarioMaps} from '../../server/scenario-maps.mjs';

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
