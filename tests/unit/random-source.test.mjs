import test from 'node:test';
import assert from 'node:assert/strict';
import {createRandomSource, createSeededRandom} from '../../js/systems/random-source.mjs';

test('la misma semilla produce la misma secuencia reproducible', () => {
  const first = createSeededRandom('tierras');
  const second = createSeededRandom('tierras');
  assert.deepEqual(Array.from({length: 8}, first), Array.from({length: 8}, second));
});

test('semillas distintas divergen y las fuentes avanzan independientemente', () => {
  const first = createSeededRandom(18);
  const second = createSeededRandom(19);
  const firstStart = first();
  const secondStart = second();
  first();
  assert.notEqual(firstStart, secondStart);
  assert.notEqual(first(), second());
});

test('una fuente explícita tiene prioridad y se valida', () => {
  const supplied = () => 0.25;
  assert.equal(createRandomSource({random: supplied, seed: 8}), supplied);
  assert.throws(() => createRandomSource({random: 1}), /función/);
  assert.throws(() => createSeededRandom({}), /semilla/);
});

test('la fuente por defecto conserva la consulta dinámica a Math.random', () => {
  const source = createRandomSource();
  const original = Math.random;
  try {
    Math.random = () => 0.75;
    assert.equal(source(), 0.75);
  } finally {
    Math.random = original;
  }
});
