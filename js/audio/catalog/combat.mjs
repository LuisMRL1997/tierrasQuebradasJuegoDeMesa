// Familias de combate: armas, respuestas del objetivo y desenlaces.
const sfx = (synth, volume = 0.6) => ({ channel: 'sfx', volume, vary: { pitch: 0.07, volume: 0.1 }, limit: 3, synth });
const noise = (from, to, length, gain = 0.4, at = 0, filter = 'bandpass') =>
  ({ wave: 'noise', from, to, length, gain, at, filter });
const tone = (wave, from, to, length, gain = 0.25, at = 0) => ({ wave, from, to, length, gain, at });

export const COMBAT_SOUNDS = {
  'combat.swing': sfx([noise(600, 2400, 0.16, 0.25)]),
  'combat.cut': sfx([noise(4200, 1500, 0.14, 0.35), tone('triangle', 300, 120, 0.1)]),
  'combat.blunt': sfx([tone('sine', 140, 50, 0.22, 0.5), noise(400, 120, 0.12, 0.4, 0, 'lowpass')], 0.8),
  'combat.thrust': sfx([noise(1500, 3600, 0.09, 0.3), tone('triangle', 420, 160, 0.09, 0.25, 0.04)]),
  'combat.melee': sfx([tone('sine', 180, 70, 0.14, 0.45), noise(900, 400, 0.08, 0.25)]),
  'combat.bite': sfx([noise(1100, 500, 0.07, 0.45), noise(900, 300, 0.08, 0.4, 0.08)]),
  'combat.shot': sfx([noise(3000, 200, 0.18, 0.7, 0, 'lowpass'), tone('square', 220, 45, 0.14, 0.2)], 0.8),
  'combat.bow': sfx([tone('triangle', 260, 90, 0.16, 0.3), noise(2000, 3800, 0.2, 0.12, 0.03)]),
  'combat.throw': sfx([noise(500, 1700, 0.24, 0.25)]),
  'combat.projectile': sfx([noise(1200, 2600, 0.2, 0.18)], 0.4),
  'combat.impact': sfx([noise(700, 200, 0.13, 0.5, 0, 'lowpass')]),
  'combat.critical': sfx([tone('square', 260, 60, 0.25, 0.25), noise(5000, 900, 0.22, 0.4)], 0.9),
  'combat.dodge': sfx([noise(900, 3000, 0.18, 0.2)]),
  'combat.status': { channel: 'sfx', volume: 0.4, limit: 2, vary: { pitch: 0.08 },
    synth: [{ wave: 'sine', from: 520, to: 300, length: 0.25, gain: 0.18 }] },
  'combat.block': sfx([tone('square', 520, 480, 0.12, 0.18), noise(2600, 1800, 0.08, 0.3)]),
  'combat.armor': sfx([tone('square', 880, 700, 0.14, 0.12), tone('sine', 1320, 1250, 0.2, 0.1)]),
  'combat.armorbreak': sfx([noise(3500, 500, 0.3, 0.5), tone('square', 400, 80, 0.3, 0.2)]),
  'combat.repair': sfx([0, 0.14, 0.28].map(at => tone('square', 900, 700, 0.06, 0.12, at))),
  'combat.damage': sfx([tone('sawtooth', 200, 90, 0.16, 0.2)]),
  'combat.heal': sfx([tone('sine', 520, 1040, 0.45, 0.2), tone('sine', 660, 1320, 0.45, 0.12, 0.08)], 0.5),
  'combat.shield': sfx([tone('triangle', 300, 600, 0.3, 0.25), tone('sine', 900, 900, 0.35, 0.1, 0.05)]),
  'combat.explosion': sfx([noise(1800, 60, 0.7, 0.8, 0, 'lowpass'), tone('sine', 90, 30, 0.6, 0.5)], 0.9),
  'combat.summon': sfx([tone('sawtooth', 80, 420, 0.6, 0.15), noise(300, 2500, 0.6, 0.2)]),
  'combat.death': sfx([tone('sawtooth', 190, 45, 0.6, 0.2), noise(500, 80, 0.4, 0.35, 0.15, 'lowpass')], 0.7),
  'combat.victory': sfx([0, 0.16, 0.32].map((at, step) => tone('triangle', 392 * (1 + step / 4), 0, 0.4, 0.3, at))),
  'combat.defeat': sfx([0, 0.3, 0.6].map((at, step) => tone('triangle', 294 / (1 + step / 3), 0, 0.5, 0.3, at)))
};
