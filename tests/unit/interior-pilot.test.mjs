import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { artResources } from '../../js/scenarios3d/cazal-pilot/resources.mjs';
import { createWalker, groundCells } from '../../js/scenarios3d/collision.mjs';
import { interiorProfile, roomFloor, windowLightStrength } from '../../js/scenarios3d/interior-pilot/layout.mjs';
import { interiorCanvases } from '../../js/scenarios3d/interior-pilot/textures.mjs';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('cada acabado interior genera color y relieve deterministas sin roundRect', () => {
  const document = {
    createElement() {
      const canvas = {
        getContext: () => ({
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData(image) { canvas.pixels = image.data; }
        })
      };
      return canvas;
    }
  };
  const pixels = (finish, seed) => interiorCanvases(document, finish, seed).map(canvas => {
    assert.equal(canvas.width, 128);
    assert.equal(canvas.height, 128);
    return canvas.pixels;
  });
  for (const kind of ['wood', 'plank', 'parquet', 'plaster', 'concrete', 'brick', 'tile', 'rug', 'textile', 'metal', 'paper']) {
    const layers = pixels(kind, 1);
    assert.equal(layers.length, 2);
    assert.notDeepEqual(...layers);
    assert.deepEqual(layers, pixels(kind, 1));
    assert.notDeepEqual(layers, pixels(kind, 2));
  }
  assert.throws(() => interiorCanvases(null, 'constructor', 0), /Acabado de interior desconocido/);
});

test('los interiores registrados tienen acabado sin aplicarlo a escenarios exteriores ni al editor', () => {
  for (const id of ['alveric-office', 'cazal-warehouse', 'cazal-mafia-house', 'vivienda', 'academy-classroom', 'interior', 'fundicion-cazal']) {
    assert.ok(interiorProfile(id), id);
  }
  for (const id of ['cazal-streets', 'cazal-sewers', 'asentamiento-improvisado', 'cueva-natural', 'toString', '']) {
    assert.equal(interiorProfile(id), null, id);
  }
  assert.match(read('js/scenarios3d/editor-app.mjs'), /createView\(\$\('viewport'\)\)/);
  assert.match(read('js/scenarios3d/explore-app.mjs'), /presentationFor: explorationPresentation/);
  assert.match(read('js/scenarios3d/online-app.mjs'), /presentationFor: explorationPresentation/);
});

test('el suelo del edificio mafioso cubre los huecos transitables desde la entrada', () => {
  const map = { npcs: [], colliders: [], terrain: [], ...JSON.parse(read('assets/scenarios/cazal-mafia-house.json')) };
  const walker = createWalker(map);
  const cells = roomFloor(groundCells(map), interiorProfile(map.id).rooms);
  const covered = (x, z) => cells.some(cell => Math.abs(cell.x - x) <= cell.width / 2
    && Math.abs(cell.z - z) <= cell.depth / 2);
  const [entry] = map.spawns;
  const pending = [[entry.x, entry.z]];
  const seen = new Set();
  for (let i = 0; i < pending.length; i++) {
    const [x, z] = pending[i];
    const key = `${x},${z}`;
    if (seen.has(key) || !walker.free(x, z)) continue;
    seen.add(key);
    assert.ok(covered(x, z), key);
    for (const [dx, dz] of [[.25, 0], [-.25, 0], [0, .25], [0, -.25]]) pending.push([x + dx, z + dz]);
  }
  assert.ok(seen.size > 1);
  assert.equal(covered(15, 15), false);
  assert.deepEqual(roomFloor([], []), []);
});

test('los haces de luz respetan Sin efectos y Reducido', () => {
  assert.equal(windowLightStrength('off'), 0);
  assert.ok(windowLightStrength('reduced') > 0);
  assert.ok(windowLightStrength('reduced') < windowLightStrength('full') / 2);
});

test('la bolsa de arte de interiores libera solo una vez los recursos compartidos', () => {
  const { own, dispose } = artResources();
  const released = [];
  const color = { dispose: () => released.push('color') };
  assert.equal(own(color), color);
  own(color);
  own({ dispose: () => released.push('relieve') });
  dispose();
  dispose();
  assert.deepEqual(released, ['color', 'relieve']);
});
