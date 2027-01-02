import assert from 'node:assert/strict';
import test from 'node:test';
import { createResolutionGovernor } from '../../js/scenarios3d/resolution.mjs';

const run = (governor, start, gap, frames) => {
  let changes = 0;
  for (let index = 0; index < frames; index++) changes += governor.sample(start + index * gap) ? 1 : 0;
  return changes;
};

test('la resolución solo baja con fotogramas lentos seguidos y no pasa del mínimo', () => {
  const governor = createResolutionGovernor(1.75);
  assert.equal(run(governor, 0, 16, 100), 0);
  // Una parada suelta, como la de un panel abierto, no cuenta.
  assert.equal(governor.sample(10000), false);
  assert.equal(governor.sample(10016), false);
  assert.equal(governor.ratio, 1.75);
  assert.ok(run(governor, 20000, 400, 60) > 1);
  assert.equal(governor.ratio, 0.5);
  run(governor, 60000, 16, 100);
  assert.equal(governor.ratio, 0.5);
});

test('un equipo ya por debajo del mínimo conserva su resolución', () => {
  const governor = createResolutionGovernor(0.4);
  assert.equal(run(governor, 0, 400, 20), 0);
  assert.equal(governor.ratio, 0.4);
});

const atFloor = () => {
  const governor = createResolutionGovernor(0.5);
  governor.sample(0);
  return governor;
};

test('el perfil ambiental solo baja tras dos escalones sostenidos y no oscila al recuperarse', () => {
  const governor = createResolutionGovernor(1);
  assert.equal(governor.economy, false);
  assert.equal(run(governor, 0, 150, 4), 1);
  assert.equal(governor.economy, false);
  assert.equal(run(governor, 600, 150, 3), 1);
  assert.equal(governor.economy, true);
  governor.wake();
  run(governor, 916, 16, 200);
  assert.equal(governor.economy, true);
  assert.equal(atFloor().economy, false);
});

test('en el mínimo, un fotograma lento deja descansar antes de volver a dibujar', () => {
  const governor = atFloor();
  governor.sample(400);
  assert.equal(governor.draws, false);
  governor.sample(1100);
  assert.equal(governor.draws, false);
  governor.sample(1200);
  assert.equal(governor.draws, true);
  // Con fotogramas rápidos vuelve a dibujar todos.
  governor.sample(1216);
  assert.equal(governor.draws, true);
});

test('la pausa está acotada y se cancela al borrarse el lienzo', () => {
  const governor = atFloor();
  governor.sample(60000);
  assert.equal(governor.draws, false);
  governor.sample(63000);
  assert.equal(governor.draws, true);
  governor.sample(63400);
  assert.equal(governor.draws, false);
  governor.wake();
  governor.sample(63416);
  assert.equal(governor.draws, true);
});

test('por encima del mínimo se dibujan todos los fotogramas', () => {
  const governor = createResolutionGovernor(1.75);
  for (let now = 0; now <= 800; now += 400) {
    governor.sample(now);
    assert.equal(governor.draws, true);
  }
});

test('en un fotograma saltado la cámara no se adelanta a la imagen', () => {
  const governor = atFloor();
  let target = 0;
  let camera = null;
  let image = null;
  const paint = () => governor.paint(() => { camera = target; }, () => { image = camera; });
  for (const [now, position] of [[16, 1], [400, 2], [500, 3], [1500, 4]]) {
    governor.sample(now);
    target = position;
    paint();
    assert.equal(camera, image);
  }
  assert.equal(image, 4);
});
