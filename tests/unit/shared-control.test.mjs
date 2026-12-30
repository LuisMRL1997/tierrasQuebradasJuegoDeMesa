import test from 'node:test';
import assert from 'node:assert/strict';
import {ambushSpring, steering} from '../../js/exploration/shared-control.mjs';

test('en cooperativo un jugador caído no pasa a manejar la figura de un compañero', () => {
  assert.deepEqual(steering('p1', ['p2', 'p3'], true), {controlled: 'p1', able: false});
  assert.deepEqual(steering('p2', ['p2'], true), {controlled: 'p2', able: true});
});

test('en solitario el mando pasa a quien siga en pie', () => {
  assert.deepEqual(steering('p1', ['p2', 'p3'], false), {controlled: 'p2', able: true});
  assert.deepEqual(steering('p3', ['p2', 'p3'], false), {controlled: 'p3', able: true});
  assert.deepEqual(steering('p1', [], false), {controlled: 'p1', able: true});
});

test('en cooperativo un acecho avisa al servidor aunque el explorador no monte combates', () => {
  const sent = [];
  ambushSpring({remote: {near: pose => sent.push(pose)}, pose: () => 'aquí'})({encounter: 'banda'});
  assert.deepEqual(sent, ['aquí']);
  ambushSpring({encounter: () => {}, start: id => sent.push(id)})({encounter: 'banda'});
  assert.deepEqual(sent, ['aquí', 'banda']);
  assert.equal(ambushSpring({}), null);
});
