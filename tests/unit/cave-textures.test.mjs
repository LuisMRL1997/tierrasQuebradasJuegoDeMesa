import assert from 'node:assert/strict';
import test from 'node:test';
import { cavePixels } from '../../js/scenarios3d/cave-pilot/textures.mjs';

test('la piedra, el barro y el agua generan mapas PBR distintos, reproducibles y opacos', () => {
  const size = 32;
  const textures = ['wall', 'floor', 'water'].map(kind => {
    const pixels = cavePixels(kind, size);
    assert.deepEqual(pixels, cavePixels(kind, size));
    assert.notDeepEqual(pixels, cavePixels(kind, size, 1530));
    for (const map of [pixels.color, pixels.surface]) {
      assert.equal(map.length, size * size * 4);
      assert.ok(map.every((value, i) => i % 4 !== 3 || value === 255));
    }
    const channel = n => pixels.surface.filter((_, i) => i % 4 === n);
    assert.ok(new Set(channel(0)).size > 16);
    assert.ok(new Set(channel(1)).size > 16);
    return pixels;
  });
  assert.notDeepEqual(textures[0].color, textures[1].color);
  assert.notDeepEqual(textures[1].color, textures[2].color);
});
