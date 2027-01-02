import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { discoveryJournal } from '../../js/exploration/discovery-journal.mjs';

const readMap = id => JSON.parse(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url)));
const city = readMap('cazal-streets');
const cave = readMap('cazal-rat-caves');
const sewers = readMap('cazal-sewers');
const maps = [cave, sewers, city];
const state = (change = {}) => ({ scenario: city.id, visited: [city.id], discovered: [], ...change });

test('la bitácora no revela lugares no visitados, puertas, enemigos ni secretos pendientes', () => {
  const current = state({
    unlocked: [city.id + '/derrumbe-cuevas'],
    discovered: [cave.id + '/cofre-grieta', city.id + '/acecho', city.id + '/aviso-puente']
  });
  assert.deepEqual(discoveryJournal(current, maps), [{
    id: city.id, name: city.name, kind: 'place', findings: [
      { id: 'aviso-puente', kind: 'clue', name: 'Aviso del puente' }
    ]
  }]);
  assert.deepEqual(discoveryJournal(state(), maps), [
    { id: city.id, name: city.name, kind: 'place', findings: [] }
  ]);
});

test('conserva las visitas y hallazgos compartidos aunque el grupo cambie de escenario', () => {
  const current = state({
    scenario: sewers.id,
    visited: [city.id, cave.id, sewers.id],
    discovered: [city.id + '/cofre-callejon', cave.id + '/bolsa-arrastrada', cave.id + '/principe-rata']
  });
  const expected = [
    { id: city.id, name: city.name, kind: 'place', findings: [
      { id: 'cofre-callejon', kind: 'secret', name: 'Cofre escondido' }
    ] },
    { id: cave.id, name: cave.name, kind: 'dungeon', findings: [
      { id: 'bolsa-arrastrada', kind: 'secret', name: 'Bolsa desgarrada' }
    ] },
    { id: sewers.id, name: sewers.name, kind: 'dungeon', findings: [] }
  ];
  const saved = JSON.stringify(current);
  assert.deepEqual(discoveryJournal(current, maps), expected);
  assert.deepEqual(discoveryJournal(JSON.parse(saved), maps), expected);
  assert.equal(JSON.stringify(current), saved);
});

test('un mapa aún no cargado no pierde el progreso ni muestra un nombre provisional', () => {
  const current = state({ visited: [city.id, cave.id], discovered: [cave.id + '/bolsa-arrastrada'] });
  assert.deepEqual(discoveryJournal(current, [city]).map(entry => entry.id), [city.id]);
  assert.deepEqual(discoveryJournal(current, maps).map(entry => entry.id), [city.id, cave.id]);
});
