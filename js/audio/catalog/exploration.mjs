// Pasos por material e interacciones del explorador.
const sfx = (synth, volume = 0.5, vary = { pitch: 0.08, volume: 0.15 }) =>
  ({ channel: 'sfx', volume, vary, limit: 3, synth });
const noise = (from, to, length, gain = 0.4, at = 0, filter = 'bandpass') =>
  ({ wave: 'noise', from, to, length, gain, at, filter });
const tone = (wave, from, to, length, gain = 0.25, at = 0) => ({ wave, from, to, length, gain, at });

export const STEP_MATERIALS = Object.freeze({
  stone: 'step.stone', cobble: 'step.stone', pavement: 'step.stone', wood: 'step.wood',
  dirt: 'step.dirt', sand: 'step.dirt', grass: 'step.grass', water: 'step.water', metal: 'step.metal'
});

export const EXPLORATION_SOUNDS = {
  'step.stone': sfx([noise(1800, 900, 0.07)]),
  'step.wood': sfx([tone('triangle', 190, 110, 0.08), noise(700, 500, 0.05, 0.2)]),
  'step.dirt': sfx([noise(500, 260, 0.1, 0.45, 0, 'lowpass')]),
  'step.grass': sfx([noise(3200, 2200, 0.11, 0.2)]),
  'step.water': sfx([noise(900, 2400, 0.16, 0.35), tone('sine', 500, 900, 0.07, 0.08, 0.04)]),
  'step.metal': sfx([tone('square', 620, 590, 0.09, 0.08), noise(3000, 2500, 0.05, 0.2)]),
  'world.door.open': sfx([tone('sawtooth', 90, 180, 0.35, 0.1), noise(600, 1200, 0.3, 0.15)], 0.6),
  'world.door.close': sfx([tone('sawtooth', 180, 80, 0.2, 0.1), noise(300, 100, 0.12, 0.6, 0.2, 'lowpass')], 0.6),
  'world.interact': sfx([tone('triangle', 420, 320, 0.08)]),
  'world.pickup': sfx([tone('sine', 700, 1200, 0.12), tone('sine', 1200, 1500, 0.1, 0.15, 0.09)]),
  'world.dialogue': sfx([tone('triangle', 260, 340, 0.09), tone('triangle', 330, 290, 0.09, 0.2, 0.11)]),
  'world.enter': sfx([noise(200, 900, 0.5, 0.25, 0, 'lowpass')]),
  'world.leave': sfx([noise(900, 200, 0.5, 0.25, 0, 'lowpass')]),
  'world.rest': sfx([tone('sine', 330, 440, 0.7, 0.2), tone('sine', 415, 554, 0.9, 0.15, 0.25)], 0.6, {})
};
