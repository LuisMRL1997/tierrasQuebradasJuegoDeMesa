import test from 'node:test';
import assert from 'node:assert/strict';
import { combatHints } from '../../js/tutorial/lessons.mjs';
import { createCombatSession } from '../helpers/combat-session.mjs';

test('la ayuda del Teúrgo usa la Curación del rango aprendido y su talento', () => {
  const session = createCombatSession();
  const actor = { cls: 'aruspice', level: 4, weapon: 0, attrs: session.zeroAttrs(), talents: [], learned: {} };
  const describeSkill = key => session.skillDescription(actor, key);
  const text = () => combatHints(actor, true, describeSkill).find(hint => hint.id === 'class:aruspice').text;

  assert.doesNotMatch(text(), /Curación:/);
  for (const [rank, health] of [[1, 3], [2, 4], [3, 5]]) {
    actor.learned.heal = rank;
    assert.match(text(), new RegExp(`Curación: Restaura ${health} PS\\.`));
  }
  actor.talents.push('signature');
  assert.match(text(), /Curación: Restaura 6 PS\./);
  const withoutDescription = combatHints(actor, true).find(hint => hint.id === 'class:aruspice');
  assert.doesNotMatch(withoutDescription.text, /Curación:/);
});
