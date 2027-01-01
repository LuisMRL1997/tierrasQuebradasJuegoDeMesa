import { createSceneRandom } from '../random.mjs';

export function addDistrictEdges(map, streets, box) {
  for (const side of ['west', 'east', 'north', 'south']) {
    const lateral = side === 'west' || side === 'east';
    const sign = side === 'west' || side === 'north' ? -1 : 1;
    const edge = (lateral ? map.size.width : map.size.depth) / 2;
    const limit = (lateral ? map.size.depth : map.size.width) / 2;
    const place = (at, y, length, height, thickness, color) => {
      const outside = sign * (edge + thickness / 2);
      if (lateral) box(color, outside, y, at, thickness, height, length);
      else box(color, at, y, outside, length, height, thickness);
    };
    const links = streets.filter(street => street.side === side).sort((a, b) => a.at - b.at);
    const masonry = (from, to) => {
      for (let start = from; start < to - 0.01; start += 3.4) {
        const width = Math.min(3.4, to - start);
        const mid = start + width / 2;
        place(mid, 0.38, width, 0.76, 0.38, '#6b605a');
        place(mid, 0.78, width, 0.12, 0.47, '#87766b');
        if (width > 0.8) {
          for (let along = start + 0.16; along < start + width; along += 0.32) {
            place(along, 1.03, 0.037, 0.45, 0.16, '#454344');
          }
          place(mid, 1.23, width, 0.055, 0.15, '#454344');
        }
      }
    };
    let start = -limit;
    for (const { at, span, reserved } of links) {
      masonry(start, at - span / 2 - 0.55);
      if (!reserved) {
        place(at, 0.72, span, 0.18, 0.13, '#ae744a');
        for (let stripe = at - span / 2 + 0.18; stripe < at + span / 2; stripe += 0.37) {
          place(stripe, 0.72, 0.14, 0.18, 0.15, '#d8bb86');
        }
        for (const end of [-1, 1]) place(at + end * span * 0.43, 0.38, 0.14, 0.76, 0.22, '#534b43');
      }
      start = at + span / 2 + 0.55;
    }
    masonry(start, limit);
  }
}

export function dressDisruptions(map, box) {
  const random = createSceneRandom(8033);
  for (const zone of map.colliders) {
    if (zone.id !== 'accidente' && zone.id !== 'puente-caido') continue;
    const { x, z, width, depth } = zone;
    const accident = zone.id === 'accidente';
    const extent = accident ? depth : depth * 0.9;
    for (const side of accident ? [-1] : [-1, 1]) {
      const line = x + side * (width / 2 - 0.1);
      box('#b49060', line, 0.49, z, 0.15, 0.22, extent);
      for (let along = -extent / 2 + 0.25; along < extent / 2; along += 0.46) {
        box('#713c31', line, 0.49, z + along, 0.18, 0.22, 0.22);
      }
      for (const end of [-1, 1]) {
        box('#524641', line, 0.26, z + end * (extent / 2 - 0.21), 0.2, 0.51, 0.17);
      }
      box('#cf9d5c', line, 0.95, z + extent * 0.29, 0.11, 0.58, 0.62);
      box('#513c32', line, 0.91, z + extent * 0.29, 0.12, 0.065, 0.09);
      box('#513c32', line, 1.04, z + extent * 0.29, 0.12, 0.12, 0.09);
    }
    for (let index = 0; index < 34; index++) {
      const dx = (random() - 0.5) * (width - 0.35);
      const dz = (random() - 0.5) * (depth - 0.25);
      if (!accident && Math.abs(dx) < width * 0.34) continue;
      const size = 0.08 + random() * 0.21;
      box(accident && index % 4 === 0 ? '#96553a' : '#82736a', x + dx, size * 0.18, z + dz,
        size, size * 0.37, size * 0.72, random() * Math.PI, (random() - 0.5) * 0.8);
    }
    if (accident) {
      box('#4e3b30', x - 0.67, 0.008, z - 0.75, 0.21, 0.012, 1.8, 0.11);
      box('#362f2b', x - 0.61, 0.008, z + 0.95, 0.23, 0.012, 1.3, -0.15);
    }
  }
}

export function dressClues(box) {
  for (const [x, z] of [[14, -3], [-24, -3]]) {
    box('#685c4f', x, .58, z, .06, 1.16, .08);
    box('#594338', x, 1.03, z, .43, .55, .065);
    box('#d0af7d', x, 1.04, z + .036, .35, .44, .012);
    for (const y of [.90, .97, 1.12]) box('#68564a', x, y, z + .044, .23, .018, .008);
    box('#806555', x, 1.035, z + .044, .12, .091, .008);
  }
  box('#684539', -23, .046, -4.5, .29, .084, .21, .26);
  box('#d3b995', -23.04, .092, -4.52, .104, .012, .077, .35);
  box('#6d6259', -12, .15, 15, .42, .30, .34, .23);
  box('#99856c', -12, .31, 15, .45, .037, .35, .23);
  box('#a58c63', -7, .21, -17, .46, .42, .34);
  for (const y of [.09, .16, .23]) box('#665c51', -7, y, -16.825, .19, .024, .013, 0, .14);
}

export function dressAlley(box, puddle) {
  const rust = '#79513d';
  const iron = '#3a3a3a';
  for (const z of [-4.1, -5.5, -6.15]) {
    box(rust, 1.07, z, 0.12, 2.14, 0.12);
    for (const y of [0.42, 1.36, 1.92]) box(iron, 1.07, z, 0.16, 0.075, 0.16);
  }
  box(rust, 1.07, -5.125, 0.12, 0.125, 2.14);
  box(rust, 2.94, -5.68, 0.12, 0.125, 1.54);
  for (const z of [-4.6, -5.87]) {
    box('#332b2e', 3, 2, z, 0.08, 0.74, 0.65);
    for (let bar = -2; bar <= 2; bar++) box(iron, 2.95, 2, z + bar * 0.1, 0.04, 0.77, 0.028);
    box(iron, 2.93, 2, z, 0.045, 0.035, 0.7);
  }
  box('#4e4035', 2, 2.65, -5.25, 2.02, 0.018, 0.025);
  for (const [x, width, height, color] of [[1.43, 0.26, 0.29, '#8a7974'], [1.83, 0.34, 0.44, '#5c6065'],
    [2.34, 0.38, 0.38, '#8d6357'], [2.72, 0.21, 0.28, '#99816a']]) {
    box(color, x, 2.65 - height / 2, -5.25, width, height, 0.028, (x - 2) / 3);
  }
  for (const [x, y, z, angle] of [[2.96, 0.78, -6.25, -0.24], [2.95, 0.86, -6.31, 0.24], [2.95, 0.79, -6.39, -0.41]]) {
    box('#7e5654', x, y, z, 0.026, 0.31, 0.043, Math.PI / 2, angle);
  }
  puddle(2.22, -5.56, 1.02, 0.66, 0.18);
  puddle(3.39, -4.73, 0.71, 0.38, -0.39);
}
