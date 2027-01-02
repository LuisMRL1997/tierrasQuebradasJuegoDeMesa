import assert from 'node:assert/strict';
import test from 'node:test';
import { soloBeatDurations } from '../../js/combat/playback-timing.mjs';

const impact = [{ side: 'Enemigo', from: 3, to: 2 }];
const move = [{ side: 'Enemigo', moved: true }];
const own = [{ side: 'Aliado', from: 3, to: 2 }];

test('los lotes cortos conservan las pausas y los movimientos originales', () => {
  assert.deepEqual(soloBeatDurations([own, impact, move]), [1100, 500, 1100]);
  assert.deepEqual(soloBeatDurations([]), []);
});

test('una ronda larga reduce solo esperas automáticas y mantiene el orden', () => {
  const beats = [own, ...Array(10).fill(impact), move, own];
  const durations = soloBeatDurations(beats);
  assert.equal(durations.length, beats.length);
  assert.equal(durations[0], 1100);
  assert.equal(durations.at(-1), 1100);
  assert.ok(Math.abs(durations.slice(1, -1).reduce((sum, value) => sum + value, 0) - 4000) < 1e-8);
  assert.ok(durations[11] > durations[1]);
  assert.ok(durations[1] < 500);
});

test('una horda extrema conserva una pausa mínima por paso automático', () => {
  const durations = soloBeatDurations(Array(100).fill(impact));
  assert.deepEqual(durations, Array(100).fill(180));
});

test('los pasos mixtos con una decisión aliada mantienen su duración', () => {
  const mixed = [own[0], impact[0]];
  const durations = soloBeatDurations([mixed, ...Array(20).fill(move)]);
  assert.equal(durations[0], 1100);
  assert.equal(durations[1], 200);
});
