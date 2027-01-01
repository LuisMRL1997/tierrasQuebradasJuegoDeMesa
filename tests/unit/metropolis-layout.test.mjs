import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER_RADIUS, segmentHitsBox } from '../../js/scenarios3d/collision.mjs';
import { metropolisLayout } from '../../js/scenarios3d/metropolis-layout.mjs';

test('la silueta exterior no tapa al héroe en los bordes al girar la cámara isométrica', () => {
  const size = { width: 64, depth: 56 };
  const streets = [
    { side: 'west', at: 0, span: 4.4 },
    { side: 'east', at: 0, span: 4.4 },
    { side: 'west', at: -8.5, span: 2.4 },
    { side: 'north', at: -4, span: 3.4 },
    { side: 'south', at: -8.5, span: 3.4 }
  ];
  const bounds = metropolisLayout(size, { seed: 8105, streets }).map(({ x, y, z, w, h, d }) => ({
    min: [x - w / 2, y - h / 2, z - d / 2],
    max: [x + w / 2, y + h / 2, z + d / 2]
  }));
  assert.ok(bounds.some(({ max }) => max[1] > 5), 'se conserva la altura de la silueta lejana');
  const edgeX = size.width / 2 - PLAYER_RADIUS;
  const edgeZ = size.depth / 2 - PLAYER_RADIUS;
  for (let along = -1; along <= 1; along += 0.025) {
    for (const side of [-1, 1]) {
      for (const [x, z] of [[side * edgeX, along * edgeZ], [along * edgeX, side * edgeZ]]) {
        for (let turn = 0; turn < 8; turn++) {
          const yaw = turn * Math.PI / 4;
          const offset = 40 / Math.sqrt(3);
          const eye = [x + offset * (Math.cos(yaw) + Math.sin(yaw)), offset,
            z + offset * (Math.cos(yaw) - Math.sin(yaw))];
          assert.ok(!bounds.some(({ min, max }) => segmentHitsBox([x, 0, z], eye, min, max)),
            `borde ${x},${z}, giro ${turn}`);
        }
      }
    }
  }
});
