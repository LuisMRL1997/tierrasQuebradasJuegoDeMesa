import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameEffects } from '../../js/vfx3d/catalog.mjs';
import { createVfxRuntime, QUALITY } from '../../js/vfx3d/runtime.mjs';
import { IMPACT_AT, planEffect } from '../../js/vfx3d/timeline.mjs';
import { readQuality, writeQuality } from '../../js/vfx3d/settings.mjs';

function fakeFactory() {
  const figures = [];
  return {
    figures,
    live: () => figures.filter(figure => !figure.disposed).length,
    create(instance) {
      const figure = { instance, updates: [], disposed: false,
        update(progress) { this.updates.push(progress); },
        dispose() { assert.equal(this.disposed, false); this.disposed = true; } };
      figures.push(figure);
      return figure;
    },
    dispose() { this.closed = true; }
  };
}

const effects = createGameEffects();
const plan = () => planEffect(effects.get('fireball'), { source: 'a', targets: [{ unit: 'b' }] });

test('la preparación, el proyectil y el impacto siguen la señal de la animación', () => {
  const instances = plan();
  const travel = instances.find(instance => instance.component === 'proyectil');
  const impact = instances.find(instance => instance.component === 'explosion');
  assert.equal(instances[0].start, 0);
  assert.ok(Math.abs(travel.start + travel.duration - IMPACT_AT) < 1e-9);
  assert.equal(impact.start, IMPACT_AT);
});

test('sin objetivos no se simulan impactos', () => {
  const instances = planEffect(effects.get('fireball'), { source: 'a' });
  assert.deepEqual(instances.map(instance => instance.component), ['recurso']);
});

test('los efectos terminan solos y liberan todas sus figuras', () => {
  const factory = fakeFactory();
  const runtime = createVfxRuntime({ factory });
  runtime.play(plan());
  assert.ok(factory.live() > 0);
  for (let step = 0; step < 60; step++) runtime.update(0.05);
  assert.equal(factory.live(), 0);
  assert.equal(runtime.stats().particles, 0);
});

test('cancelar y cerrar no dejan recursos vivos', () => {
  const factory = fakeFactory();
  const runtime = createVfxRuntime({ factory });
  runtime.play(plan());
  runtime.cancel();
  assert.equal(factory.live(), 0);
  runtime.play(plan());
  runtime.dispose();
  assert.equal(factory.live(), 0);
  assert.equal(factory.closed, true);
});

test('en pausa los efectos no avanzan', () => {
  const factory = fakeFactory();
  const runtime = createVfxRuntime({ factory });
  runtime.play(plan());
  for (let step = 0; step < 100; step++) runtime.update(0);
  assert.equal(factory.live(), runtime.stats().active);
  assert.ok(runtime.stats().active > 0);
});

test('los estados persisten mientras existan y se retiran al desaparecer', () => {
  const factory = fakeFactory();
  const runtime = createVfxRuntime({ factory });
  const entry = signature => ({ key: 'state:a:burn', signature, instance: plan()[0] });
  runtime.setPersistent([entry('1')]);
  runtime.setPersistent([entry('1')]);
  for (let step = 0; step < 100; step++) runtime.update(0.05);
  runtime.cancel();
  assert.equal(factory.figures.length, 1);
  assert.equal(factory.live(), 1);
  runtime.setPersistent([entry('2')]);
  assert.equal(factory.figures.length, 2);
  runtime.setPersistent([]);
  assert.equal(factory.live(), 0);
});

test('la calidad limita partículas y puede desactivar los efectos', () => {
  const factory = fakeFactory();
  const runtime = createVfxRuntime({ factory, quality: 'low' });
  for (let index = 0; index < 100; index++) runtime.play(plan());
  assert.ok(runtime.stats().particles <= QUALITY.low.limit);
  runtime.configure({ quality: 'off' });
  assert.equal(factory.live(), 0);
  runtime.play(plan());
  assert.equal(factory.live(), 0);
  assert.throws(() => runtime.configure({ quality: 'ultra' }), /desconocida/);
});

test('la preferencia de calidad tolera almacenamiento bloqueado o corrupto', () => {
  const blocked = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  assert.equal(readQuality(blocked), 'medium');
  assert.equal(writeQuality(blocked, 'low'), false);
  assert.equal(readQuality({ getItem: () => 'ultra' }), 'medium');
  assert.equal(readQuality(null), 'medium');
});

test('el fotograma fijo caduca con tiempo real aunque la animación esté detenida', () => {
  const factory = fakeFactory();
  const runtime = createVfxRuntime({ factory });
  runtime.play(plan(), { still: true });
  runtime.update(0, 0.5);
  assert.ok(factory.live() > 0);
  runtime.update(0, 0.7);
  assert.equal(factory.live(), 0);
  assert.equal(runtime.stats().particles, 0);
});

test('un golpe sin preparación ni proyectil impacta cuando cambian los PS', () => {
  const blade = effects.get('weapon:blade');
  const [hit] = planEffect(blade, { source: 'a', targets: [{ unit: 'b' }] });
  assert.equal(hit.start, IMPACT_AT);
  const [sourceless] = planEffect(blade, { targets: [{ unit: 'b' }], onHit: true });
  assert.equal(sourceless.start, IMPACT_AT);
});
