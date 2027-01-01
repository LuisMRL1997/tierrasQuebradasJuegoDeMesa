// Diario y plano calculados sobre el estado que confirma una sala cooperativa real.
import assert from 'node:assert/strict';
import test from 'node:test';
import { knownScenarios, mapPlaces } from '../../js/exploration/map-knowledge.mjs';
import { questJournal } from '../../js/exploration/quest-journal.mjs';
import { scenarioOf } from '../../js/exploration/state.mjs';
import { createRecoverableRoomService } from '../../server/room-checkpoint.mjs';
import { scenarioMaps } from '../../server/scenario-maps.mjs';
import { table } from '../helpers/campaign-room.mjs';

test('el diario compartido sale del estado del servidor y cada jugador conserva su escenario', () => {
  const room = table(createRecoverableRoomService({ rulesVersion: 'test', makeSeed: () => 'semilla1' }));
  room.toStreet();
  const shared = () => room.game().exploration;
  const known = () => knownScenarios(shared(), 'cazal-streets').map(id => scenarioMaps()[id]);
  const journal = () => questJournal(shared(), known());

  assert.equal(journal().find(entry => entry.id === 'nino-desaparecido').status, 'active');
  assert.equal(journal().some(entry => entry.id === 'limpieza-ciudad'), false);

  room.interact(1, 'barrendera');
  assert.equal(journal().find(entry => entry.id === 'limpieza-ciudad').status, 'available');

  assert.notEqual(scenarioOf(shared(), 'p1'), undefined);
  assert.equal(scenarioOf(shared(), 'p2'), 'cazal-streets');
  assert.deepEqual(knownScenarios(shared(), 'cazal-streets'), ['alveric-office', 'cazal-streets']);
  const places = mapPlaces(shared(), scenarioMaps()['cazal-streets']);
  assert.ok(places.every(item => !['cocodrilo', 'mafioso', 'basurero-1'].includes(item.id)));
});
