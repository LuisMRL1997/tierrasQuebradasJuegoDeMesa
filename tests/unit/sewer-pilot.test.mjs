import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fogSettings } from '../../js/scenarios3d/ambience.mjs';
import { artResources } from '../../js/scenarios3d/cazal-pilot/resources.mjs';
import { groundCells } from '../../js/scenarios3d/collision.mjs';
import { sewerFloor } from '../../js/scenarios3d/sewer-pilot/footprint.mjs';
import { channelCutouts, isSewer, sewerAtmosphere, sewerEffectProfile, sewerGrates, sewerWater } from '../../js/scenarios3d/sewer-pilot/layout.mjs';
import { sewerCanvas } from '../../js/scenarios3d/sewer-pilot/textures.mjs';

test('la presentación reconoce solo las dos alcantarillas', () => {
  for (const id of ['cazal-sewers', 'alcantarillado']) assert.ok(isSewer({ id }));
  for (const id of ['asentamiento-improvisado', 'cazal-streets', 'alveric-office']) assert.equal(isSewer({ id }), false);
  assert.equal(isSewer(null), false);
});

test('Sin efectos apaga la niebla y las animaciones de alcantarilla', () => {
  assert.equal(fogSettings({}, sewerAtmosphere, '#000000', 'off'), null);
  assert.deepEqual(sewerEffectProfile('off'), { speed: 0, water: 0, vapor: 0, droplets: 0, flies: 0 });
  for (const level of ['full', 'low']) {
    assert.deepEqual(fogSettings({}, sewerAtmosphere, '#000000', level), ['#121c19', 36, 57]);
    assert.ok(sewerEffectProfile(level).speed > 0);
  }
});

test('Reducido limita las ondas y el vapor, y desactiva las moscas y goteras', () => {
  const full = sewerEffectProfile('full');
  const reduced = sewerEffectProfile('reduced');
  assert.ok(reduced.speed > 0 && reduced.speed <= full.speed / 2);
  assert.ok(reduced.water > 0 && reduced.water <= full.water / 2);
  assert.ok(reduced.vapor > 0 && reduced.vapor <= full.vapor / 2);
  assert.equal(reduced.flies, 0);
  assert.equal(reduced.droplets, 0);
});

test('los canales cortan el suelo según su huella y las charcas vadeables conservan el piso', () => {
  for (const id of ['cazal-sewers', 'alcantarillado']) {
    const map = JSON.parse(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url)));
    const zones = sewerWater({ terrain: [], ...map });
    assert.equal(zones.length, map.objects.filter(({ type }) => ['canal_aguas', 'charco'].includes(type)).length);
    assert.equal(channelCutouts(zones).length, map.objects.filter(({ type }) => type === 'canal_aguas').length);
    for (const zone of channelCutouts(zones)) {
      const source = zones.find(item => item.x === zone.x && item.z === zone.z);
      assert.ok(Math.abs(zone.width * zone.depth - source.width * source.depth) < 1e-8);
    }
  }
  assert.deepEqual(sewerWater({ objects: [] }), []);
  assert.deepEqual(channelCutouts([]), []);
});

test('la planta visible incluye los pasos y las entradas, pero no el exterior', () => {
  for (const [id, inside, outside] of [
    ['cazal-sewers', [[0, -10], [-10, 10], [12, 5], [7, -9], [0, 21]], [[4, 0], [4, 16], [-21, 0], [-8, -20]]],
    ['alcantarillado', [[0, 4], [-8, 7], [0, -7], [8, 4]], [[4, 0], [4, 8], [8, 8], [-10.5, 4]]]
  ]) {
    const map = { terrain: [], ...JSON.parse(readFileSync(new URL(`../../assets/scenarios/${id}.json`, import.meta.url))) };
    const cells = sewerFloor(map, groundCells(map));
    const covered = ([x, z]) => cells.some(cell => Math.abs(cell.x - x) <= cell.width / 2
      && Math.abs(cell.z - z) <= cell.depth / 2);
    assert.ok([...inside, ...map.spawns.map(({ x, z }) => [x, z])].every(covered));
    assert.ok(outside.every(point => !covered(point)));
    assert.equal(sewerGrates(map).length, id === 'alcantarillado' ? 7 : 0);
  }
  const cells = [{ x: 0, z: 0, width: 1, depth: 1 }];
  assert.deepEqual(sewerFloor({ id: 'otro' }, cells), []);
  assert.deepEqual(sewerFloor({ id: 'alcantarillado', objects: [] }, cells), []);
  assert.deepEqual(sewerGrates({ objects: [] }), []);
});

test('los acabados de 512 px son deterministas sin Canvas2D.roundRect', () => {
  function sample(kind, seed) {
    let signature = 0;
    const record = (...values) => { signature = values.reduce((value, next) => value * 1.07 + next, signature % 4096); };
    const context = {
      fillRect: (x, y, w, h) => { signature += (x + y + signature % 2) * w * h; },
      createLinearGradient: () => ({ addColorStop() {} }),
      beginPath() {}, fill() {}, stroke() {},
      moveTo: record, quadraticCurveTo: record, arc: record
    };
    const document = { createElement: () => ({ getContext: () => context }) };
    const canvas = sewerCanvas(document, kind, seed);
    assert.equal(canvas.width, 512);
    assert.equal(canvas.height, 512);
    return signature;
  }
  for (const kind of ['concrete', 'relief', 'roughness', 'steel', 'sludge', 'water']) {
    assert.equal(sample(kind, 1), sample(kind, 1));
    assert.notEqual(sample(kind, 1), sample(kind, 2));
  }
});

test('el registro de recursos de alcantarilla libera cada recurso una sola vez', () => {
  const resources = artResources();
  let released = 0;
  const texture = { dispose: () => released++ };
  assert.equal(resources.own(texture), texture);
  resources.own(texture);
  resources.own({ dispose: () => released++ });
  resources.dispose();
  resources.dispose();
  assert.equal(released, 2);
});
