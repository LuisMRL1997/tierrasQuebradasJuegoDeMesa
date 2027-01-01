import test from 'node:test';
import assert from 'node:assert/strict';
import { C } from '../../js/data/class-catalog.mjs';
import { classSummaries, combatHints, creatorHints, explorationHints } from '../../js/tutorial/lessons.mjs';

test('la ayuda de creación nombra las siete clases del catálogo', () => {
  assert.equal(classSummaries.length, 7);
  for (const [id, info] of Object.entries(C)) {
    assert.match(creatorHints(0, id)[0].text, new RegExp(info.name));
  }
  assert.deepEqual(creatorHints(-1, 'invalid'), []);
});

test('Cazal muestra servicios de proximidad sin anunciarlos en otros escenarios', () => {
  assert.equal(explorationHints('alveric-office').length, 4);
  assert.equal(explorationHints('cazal-streets', 'merchant').at(-1).id, 'explore:merchant');
  assert.equal(explorationHints('cazal-streets', 'container').at(-1).id, 'explore:container');
  assert.deepEqual(explorationHints('other', 'merchant'), []);
});

test('las mecánicas de clase solo aparecen en el turno propio', () => {
  for (const cls of Object.keys(C)) {
    const actor = { cls, learned: { acDis: 1 } };
    assert.deepEqual(combatHints(actor, false).map(step => step.id), ['combat:order']);
    assert.equal(combatHints(actor, true)[1].id, `class:${cls}`);
    assert.equal(combatHints(actor, true).at(-1).id, 'combat:end');
  }
  assert.match(combatHints({ cls: 'arcanista', learned: { acDis: 1 } }, true)[1].text, /taquiones/);
  assert.equal(combatHints({ cls: 'unknown' }, true)[1].id, 'combat:move');
});
