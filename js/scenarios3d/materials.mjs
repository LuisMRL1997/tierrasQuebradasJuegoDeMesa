// Apariencia compartida: un mapa puede sustituir color o acabado sin tocar colisiones.
export const LIGHTING = Object.freeze({
  day: { sky: '#9fc4df', ambient: '#dfeaf5', ambientIntensity: 1.6, sun: '#fff1d6', sunIntensity: 2.4 },
  night: { sky: '#0d0b10', ambient: '#8a86a8', ambientIntensity: 0.9, sun: '#8fa6d8', sunIntensity: 0.9 },
  interior: { sky: '#120c0a', ambient: '#ffcf9e', ambientIntensity: 0.8, sun: '#ffb877', sunIntensity: 0.9 }
});

const material = (color, roughness = 0.85, metalness = 0.05, extra = {}) =>
  Object.freeze({ color, roughness, metalness, ...extra });

export const materials = Object.freeze({
  wood: material('#7a5234'),
  darkWood: material('#4a3022'),
  stone: material('#6f6a66'),
  darkStone: material('#45424a'),
  brick: material('#7d4034'),
  plaster: material('#8c7b68'),
  iron: material('#4b4f55', 0.5, 0.7),
  brass: material('#b08a46', 0.35, 0.8),
  copper: material('#a35f3c', 0.45, 0.75),
  cloth: material('#7a2e2b'),
  paper: material('#d9cda9'),
  leaves: material('#3f6b38'),
  grass: material('#4f7a3b'),
  flower: material('#d86a8a'),
  dirt: material('#6b4c34'),
  sand: material('#c8ad74'),
  rock: material('#77726b'),
  water: material('#2f6480', 0.2, 0.3, { opacity: 0.8 }),
  cobble: material('#4c494b'),
  pavement: material('#66615e'),
  roof: material('#33262a'),
  glass: material('#31404a', 0.2, 0.4),
  glow: material('#ffb45c', 0.6, 0, { emissive: '#ff8a2a' }),
  fire: material('#ff6a1f', 0.6, 0, { emissive: '#ff4a0a' }),
  paint: material('#8f2f2b', 0.45, 0.35),
  rubber: material('#1f1d1e', 0.95, 0),
  tin: material('#8d9499', 0.45, 0.65),
  rust: material('#8a4a2a', 0.8, 0.3),
  sandstone: material('#c49a62'),
  thatch: material('#a8884a', 0.95, 0),
  deadWood: material('#8a7a68', 0.95, 0),
  coatBay: material('#7a4526'),
  coatBlack: material('#27211f'),
  coatWhite: material('#d8d2c4'),
  coatGrey: material('#7f7b76'),
  mane: material('#231712'),
  petalRed: material('#c4362f'),
  petalYellow: material('#e3bd34'),
  petalBlue: material('#4a6fc4'),
  petalWhite: material('#e8e4da'),
  petalViolet: material('#8a54b0'),
  wilted: material('#7d6238', 0.95, 0),
  concrete: material('#8c8a85', 0.95, 0),
  sewage: material('#4f5a2c', 0.3, 0.1, { opacity: 0.88 }),
  crystalBlue: material('#6fc2ff', 0.2, 0.1, { emissive: '#1c5c99' }),
  crystalViolet: material('#b58aff', 0.2, 0.1, { emissive: '#4a2390' }),
  crystalGreen: material('#7ff0b8', 0.2, 0.1, { emissive: '#177a52' })
});
