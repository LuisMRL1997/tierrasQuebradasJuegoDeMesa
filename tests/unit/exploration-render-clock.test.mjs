import assert from 'node:assert/strict';
import test from 'node:test';
import { createExplorationRenderClock } from '../../js/scenarios3d/exploration-render-clock.mjs';
import { createResolutionGovernor } from '../../js/scenarios3d/resolution.mjs';

test('la exploración normal dibuja cada fotograma con el salto de tiempo acotado', () => {
  const clock = createExplorationRenderClock();
  assert.equal(clock.next(0), 0);
  assert.equal(clock.next(16), 0.016);
  assert.equal(clock.next(116), 0.05);
  assert.equal(clock.mode, 'active');
});

test('la gestión opaca suspende el dibujo y al cerrar no acumula el tiempo oculto', () => {
  const clock = createExplorationRenderClock();
  clock.next(10);
  assert.equal(clock.next(20, { covered: true }), null);
  assert.equal(clock.next(1000, { covered: true, visualRevision: 1 }), null);
  assert.equal(clock.mode, 'covered');
  assert.equal(clock.next(2000, { visualRevision: 1 }), 0);
  assert.equal(clock.next(2016, { visualRevision: 1 }), 0.016);
});

test('un resultado modal mantiene el último fotograma y permite redibujar al cambiar la vista', () => {
  const clock = createExplorationRenderClock();
  clock.next(0);
  assert.equal(clock.next(10, { modal: true }), 0);
  assert.equal(clock.next(500, { modal: true }), null);
  assert.equal(clock.next(550, { modal: true, visualRevision: 1 }), 0);
  assert.equal(clock.next(700, { modal: true, visualRevision: 1 }), null);
  assert.equal(clock.mode, 'modal');
  assert.equal(clock.next(800, { visualRevision: 1 }), 0);
});

test('al retirar el combate opaco se dibuja la victoria una vez y luego se reanuda la exploración', () => {
  const clock = createExplorationRenderClock();
  clock.next(0);
  assert.equal(clock.next(20, { covered: true }), null);
  assert.equal(clock.next(3000, { covered: true }), null);
  assert.equal(clock.next(6000, { modal: true }), 0);
  assert.equal(clock.next(7000, { modal: true }), null);
  assert.equal(clock.next(8000), 0);
  assert.equal(clock.next(8016), 0.016);
});

test('con movimiento reducido el reposo dibuja como máximo cada 250 ms y el movimiento tiene prioridad', () => {
  const clock = createExplorationRenderClock();
  const idle = { reducedIdle: true };
  assert.equal(clock.next(0, idle), 0);
  assert.equal(clock.next(16, idle), null);
  assert.equal(clock.next(249, idle), null);
  assert.equal(clock.next(250, idle), 0.25);
  assert.equal(clock.next(270), 0.02);
  assert.equal(clock.next(286), 0.016);
  assert.equal(clock.next(300, idle), 0.014);
  assert.equal(clock.next(310, { ...idle, visualRevision: 1 }), 0.01);
  assert.equal(clock.next(320, { ...idle, visualRevision: 1 }), null);
});

test('reiniciar la exploración no hereda un fotograma ni el reloj de otro escenario', () => {
  const clock = createExplorationRenderClock();
  clock.next(1000, { modal: true });
  clock.reset();
  assert.equal(clock.mode, null);
  assert.equal(clock.next(10000), 0);
});

test('la cadencia elegida para el reposo reducido no desactiva el perfil ambiental completo', () => {
  const clock = createExplorationRenderClock();
  const governor = createResolutionGovernor(1);
  const frame = (now, options) => {
    if (clock.next(now, options) !== null) governor.sample(now, clock.frameCost);
  };
  frame(0);
  frame(150);
  frame(300);
  for (let now = 316; now <= 2316; now += 250) {
    frame(now, { reducedIdle: true });
    frame(now + 16, { reducedIdle: true });
  }
  frame(2500);
  frame(2516);
  assert.equal(governor.ratio, 1);
  assert.equal(governor.economy, false);

  frame(2666);
  frame(2816);
  frame(2966, { covered: true });
  frame(5000);
  frame(5150);
  frame(5300);
  assert.equal(governor.ratio, 1);
  frame(5450);
  assert.equal(governor.ratio, 0.7);
});

test('el reposo reducido sí adapta la calidad si el primer RAF tras dibujar llega tarde', () => {
  const clock = createExplorationRenderClock();
  const governor = createResolutionGovernor(1);
  const idle = { reducedIdle: true };
  for (let now = 0; now <= 1500; now += 250) {
    assert.notEqual(clock.next(now, idle), null);
    governor.sample(now, clock.frameCost);
    assert.equal(clock.next(now + 150, idle), null);
  }
  assert.equal(governor.economy, true);
});

test('el grupo recupera los pasos de animación omitidos una sola vez al redibujar', () => {
  const clock = createExplorationRenderClock();
  const governor = createResolutionGovernor(0.5);
  const animation = [];
  const frame = (now, options) => {
    if (clock.next(now, options) === null) return;
    governor.sample(now, clock.frameCost);
    governor.paint(() => {}, () => animation.push(Math.round(clock.takeAnimationDelta() * 1000)));
  };
  frame(0);
  frame(400);
  frame(416);
  frame(800);
  assert.deepEqual(animation, [0]);
  frame(1200);
  frame(1216);
  assert.deepEqual(animation, [0, 166, 16]);

  frame(1600);
  frame(1700, { covered: true });
  clock.reset();
  frame(2500);
  assert.deepEqual(animation, [0, 166, 16, 0]);
});
