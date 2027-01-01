import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { artResources, isCazalStreet } from '../../js/scenarios3d/cazal-pilot/resources.mjs';
import { addDistrictEdges, dressDisruptions } from '../../js/scenarios3d/cazal-pilot/district-details.mjs';
import { curbLayout, streetClearance, wallNooks } from '../../js/scenarios3d/cazal-pilot/street-layout.mjs';
import { stoneCanvases } from '../../js/scenarios3d/cazal-pilot/textures.mjs';
import { dryGround, waterZones } from '../../js/scenarios3d/cazal-pilot/water-layout.mjs';

test('el canal y las albercas sustituyen el pavimento sin recortar el suelo contiguo', () => {
  const map = {
    size: { width: 12, depth: 12 },
    ground: 'cobble',
    terrain: [{ type: 'water', x: -4, z: 0, width: 2, depth: 4 }],
    objects: [{ type: 'water_pool', x: 1, z: 1, size: [1, 0.06, 1], scale: 2 }]
  };
  const [canal, pool] = waterZones(map);
  assert.deepEqual(canal, { ...map.terrain[0], elevation: 0, canal: true });
  assert.deepEqual(pool, { x: 1, z: 1, width: 2, depth: 2, elevation: 0, canal: false });
  const dryCell = { type: 'cobble', x: 1, z: 1, width: 4, depth: 4, elevation: 0 };
  const wetCell = { ...dryCell, type: 'water', x: -4 };
  const remaining = dryGround([dryCell, wetCell], [pool]);
  assert.equal(remaining.reduce((area, part) => area + part.width * part.depth, 0), 12);
  for (const part of remaining) {
    assert.equal(part.type, 'cobble');
    assert.ok(Math.abs(part.x - pool.x) >= (part.width + pool.width) / 2
      || Math.abs(part.z - pool.z) >= (part.depth + pool.depth) / 2);
  }
  assert.deepEqual(waterZones({ ...map, terrain: [], objects: [] }), []);
  assert.deepEqual(dryGround([dryCell], []), [dryCell]);
  assert.deepEqual(dryGround([{ ...dryCell, width: 1, depth: 1 }], [pool]), []);
});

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

test('el mobiliario decorativo respeta fachadas, entradas y bordes del agua de Cazal', () => {
  const map = JSON.parse(readFileSync(new URL('../../assets/scenarios/cazal-streets.json', import.meta.url), 'utf8'));
  const clear = streetClearance(map);
  for (const { x, z } of wallNooks) assert.ok(clear(x, z, 0.59), `${x}, ${z}`);
  for (const { x, z } of [...map.terrain.filter(zone => zone.type === 'water'),
    ...map.objects.filter(object => ['door', 'water_pool'].includes(object.type))]) {
    assert.equal(clear(x, z, 0.1), false);
  }
  assert.equal(streetClearance({ ...map, objects: [], terrain: [] })(0, 0, 0.5), true);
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

test('el borde tiene barreras locales salvo en el enlace reservado y no invade el mapa', () => {
  const pieces = [];
  addDistrictEdges({ size: { width: 64, depth: 56 } }, [
    { side: 'west', at: -8.5, span: 2.4, reserved: true },
    { side: 'west', at: 0, span: 4.4 }
  ], (...args) => pieces.push(args));
  assert.ok(pieces.every(([, x, , z, w, , d]) => Math.abs(x) - w / 2 >= 32 - 1e-8
    || Math.abs(z) - d / 2 >= 28 - 1e-8));
  assert.ok(pieces.some(([, x, , z]) => x < -32 && z === 0));
  assert.equal(pieces.some(([, x, , z, , , d]) => x < -32 && Math.abs(z + 8.5) < (d + 2.4) / 2), false);
  let unrelated = 0;
  dressDisruptions({ colliders: [{ id: 'otro' }] }, () => { unrelated++; });
  assert.equal(unrelated, 0);
});
