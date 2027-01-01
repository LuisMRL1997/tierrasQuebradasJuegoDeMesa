import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fogSettings } from '../../js/scenarios3d/ambience.mjs';
import { artResources } from '../../js/scenarios3d/cazal-pilot/resources.mjs';
import { channelCutouts, isSewer, sewerAtmosphere, sewerEffectsEnabled, sewerWater } from '../../js/scenarios3d/sewer-pilot/layout.mjs';
import { sewerCanvas } from '../../js/scenarios3d/sewer-pilot/textures.mjs';

test('la presentación reconoce solo las dos alcantarillas', () => {
  for (const id of ['cazal-sewers', 'alcantarillado']) assert.ok(isSewer({ id }));
  for (const id of ['asentamiento-improvisado', 'cazal-streets', 'alveric-office']) assert.equal(isSewer({ id }), false);
  assert.equal(isSewer(null), false);
});

test('Sin efectos apaga la niebla y las animaciones de alcantarilla', () => {
  assert.equal(fogSettings({}, sewerAtmosphere, '#000000', 'off'), null);
  assert.equal(sewerEffectsEnabled('off'), false);
  for (const level of ['full', 'low']) {
    assert.deepEqual(fogSettings({}, sewerAtmosphere, '#000000', level), ['#121c19', 36, 57]);
    assert.equal(sewerEffectsEnabled(level), true);
  }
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

test('los acabados de 512 px son deterministas sin Canvas2D.roundRect', () => {
  function sample(kind, seed) {
    let signature = 0;
    const context = {
      fillRect: (x, y, w, h) => { signature += (x + y + signature % 2) * w * h; },
      createRadialGradient: () => ({ addColorStop() {} })
    };
    const document = { createElement: () => ({ getContext: () => context }) };
    const canvas = sewerCanvas(document, kind, seed);
    assert.equal(canvas.width, 512);
    assert.equal(canvas.height, 512);
    return signature;
  }
  for (const kind of ['concrete', 'relief', 'steel', 'sludge', 'water']) {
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
