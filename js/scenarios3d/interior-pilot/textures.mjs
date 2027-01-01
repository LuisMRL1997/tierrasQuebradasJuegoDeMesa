const SIZE = 128;
const TAU = Math.PI * 2;
const mod = (value, period) => ((value % period) + period) % period;
const edge = (value, distance) => Math.min(1, Math.min(value, 1 - value) / distance);

function noise(x, y, seed) {
  const n = Math.imul(x + seed, 1597334677) ^ Math.imul(y - seed, 3812015801);
  return (Math.imul(n ^ (n >>> 16), 2246822519) >>> 0) / 4294967296;
}

function wood(x, y, seed, planks = false, parquet = false) {
  if (parquet && (Math.floor(x * 2) + Math.floor(y * 2)) % 2) [x, y] = [y, x];
  const row = Math.floor(y * (parquet ? 12 : 6));
  const board = mod(x * (parquet ? 2 : 1) + (parquet ? 0 : noise(row, 0, seed)), 1);
  const line = Math.sin(TAU * (y * 26 + .22 * Math.sin(TAU * x)
    + .12 * Math.sin(TAU * (2 * x + 5 * y))));
  const joint = planks ? Math.min(edge(board, .012), edge(mod(y * (parquet ? 12 : 6), 1), .05)) : 1;
  return [.60 + line * .06 + noise(row, 1, seed) * .16 - (1 - joint) * .28, joint * .68 + .06 * line];
}

const grain = {
  wood: (x, y, seed) => wood(x, y, seed),
  plank: (x, y, seed) => wood(x, y, seed, true),
  parquet: (x, y, seed) => wood(x, y, seed, true, true),
  plaster(x, y) {
    const cloud = Math.sin(TAU * (3 * x + y)) * Math.cos(TAU * (x - 3 * y));
    return [.78 + cloud * .055, .55 + cloud * .13];
  },
  concrete(x, y) {
    const cloud = .65 * Math.cos(TAU * (x + 2 * y)) + .35 * Math.sin(TAU * (2 * x - y));
    const seam = Math.min(edge(x, .021), edge(y, .021));
    return [.63 + cloud * .085 - (1 - seam) * .19, seam * .48 + cloud * .12];
  },
  brick(x, y, seed) {
    const row = Math.floor(y * 8);
    const column = x * 4 + (row % 2) * .5;
    const face = Math.min(edge(mod(column, 1), .07), edge(mod(y * 8, 1), .13));
    return [.35 + face * (.28 + noise(Math.floor(column) % 4, row, seed) * .18), face * .73];
  },
  tile(x, y) {
    const a = mod(x * 2, 1);
    const b = mod(y * 2, 1);
    const inset = Math.min(edge(a, .035), edge(b, .035));
    const diamond = Math.abs(a - .5) + Math.abs(b - .5);
    const pattern = diamond < .22 || diamond > .82 ? .63 : .9;
    return [.3 + inset * (pattern - .3), inset * .76];
  },
  rug(x, y) {
    const border = Math.min(x, y, 1 - x, 1 - y);
    const motif = Math.abs(mod(x * 5, 1) - .5) + Math.abs(mod(y * 3, 1) - .5) < .25;
    const weave = Math.sin(x * TAU * 32) * Math.sin(y * TAU * 32) * .08;
    const ornament = (border > .035 && border < .075) || (border > .105 && border < .12) || (border > .15 && motif);
    return [(ornament ? .91 : .48) + weave, .52 + weave];
  },
  textile(x, y) {
    const thread = Math.sin(x * TAU * 32) * Math.sin(y * TAU * 32) * .13;
    return [.69 + thread, .5 + thread];
  },
  metal(x, y) {
    const brush = Math.sin(y * TAU * 29) * Math.cos(x * TAU * 2) * .11;
    return [.67 + brush, .5 + brush];
  },
  paper(x, y) {
    const rule = x > .12 && x < .86 && y > .12 && y < .85 && mod(y * 12, 1) < .18;
    return [rule ? .54 : .91, .6];
  }
};

export function interiorCanvases(document, finish, seed) {
  if (!Object.hasOwn(grain, finish)) throw new RangeError(`Acabado de interior desconocido: ${finish}`);
  const layers = Array.from({ length: 2 }, () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    return { canvas, ctx, pixels: ctx.createImageData(SIZE, SIZE) };
  });
  const [color, surface] = layers.map(layer => layer.pixels.data);
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const grit = noise(i, j, seed) - .5;
      const [shade, relief] = grain[finish](i / SIZE, j / SIZE, seed);
      const k = (j * SIZE + i) * 4;
      color[k] = color[k + 1] = color[k + 2] = (shade + grit * .13) * 255;
      color[k + 3] = 255;
      surface[k] = (relief + grit * .15) * 255;
      surface[k + 1] = (finish === 'metal' ? .69 : .88) * 255 + grit * 22 - relief * 28;
      surface[k + 2] = surface[k + 3] = 255;
    }
  }
  for (const { ctx, pixels } of layers) ctx.putImageData(pixels, 0, 0);
  return layers.map(layer => layer.canvas);
}
