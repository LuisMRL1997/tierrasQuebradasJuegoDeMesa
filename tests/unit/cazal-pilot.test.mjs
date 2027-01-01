import test from 'node:test';
import assert from 'node:assert/strict';
import { artResources, isCazalStreet } from '../../js/scenarios3d/cazal-pilot/resources.mjs';
import { curbLayout, streetFires } from '../../js/scenarios3d/cazal-pilot/street-layout.mjs';
import { stoneCanvases } from '../../js/scenarios3d/cazal-pilot/textures.mjs';

test('las texturas de piedra se dibujan con Canvas2D sin roundRect', () => {
  const paths = [];
  const document = {
    createElement() {
      const canvas = {};
      const steps = [];
      paths.push(steps);
      canvas.getContext = () => ({
        canvas,
        fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
        arcTo(...args) { steps.push(args); },
        createLinearGradient: () => ({ addColorStop() {} })
      });
      return canvas;
    }
  };
  for (const flagstone of [false, true]) {
    const textures = stoneCanvases(document, flagstone);
    assert.deepEqual(Object.values(textures).map(canvas => canvas.width), [512, 512, 512]);
  }
  assert.equal(paths.length, 6);
  for (const steps of paths) assert.ok(steps.length > 0);
});

test('los fuegos mantienen libre el eje de la calle y las entradas', () => {
  assert.ok(streetFires.some(fire => fire.barrel));
  assert.ok(streetFires.some(fire => !fire.barrel));
  for (const { x, z } of streetFires) {
    assert.ok(Math.abs(z) > 2.5);
    for (const door of [-1, 5.5]) assert.ok(Math.hypot(x - door, z + 3) > 1.3);
  }
});

test('la decoración de Cazal reconoce solo el escenario de las calles', () => {
  assert.equal(isCazalStreet({ id: 'cazal-streets' }), true);
  assert.equal(isCazalStreet({ id: 'alveric-office' }), false);
  assert.equal(isCazalStreet(), false);
});

test('los bordillos y las matas son reproducibles, irregulares y no ocupan el eje de la calle', () => {
  const layout = curbLayout();
  assert.deepEqual(layout, curbLayout());
  assert.ok(new Set(layout.curb.map(({ length }) => length)).size > 10);
  assert.ok(layout.weeds.length > 0);
  for (const { x, z } of [...layout.curb, ...layout.weeds]) {
    assert.ok(Math.abs(x) <= 12 && Math.abs(z) >= 2);
  }
});

test('la presentación libera los recursos una sola vez aunque se comparta un material', () => {
  const resources = artResources();
  const disposed = [];
  for (const label of ['geometry', 'material', 'texture', 'instances']) {
    const resource = { dispose: () => disposed.push(label) };
    assert.equal(resources.own(resource), resource);
    resources.own(resource);
  }
  assert.deepEqual(disposed, []);
  resources.dispose();
  resources.dispose();
  assert.deepEqual(disposed, ['geometry', 'material', 'texture', 'instances']);
});
