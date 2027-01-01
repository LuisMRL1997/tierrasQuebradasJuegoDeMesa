// Sonidos de interfaz: breves y suaves.
const ui = (synth, volume = 0.35) => ({ channel: 'ui', volume, limit: 2, synth });
const tone = (from, to, length, at = 0, wave = 'sine', gain = 0.3) => ({ wave, from, to, length, at, gain });

export const UI_SOUNDS = {
  'ui.navigate': ui([tone(520, 620, 0.05)], 0.2),
  'ui.select': ui([tone(660, 880, 0.07)]),
  'ui.confirm': ui([tone(587, 0, 0.09), tone(880, 0, 0.14, 0.07)]),
  'ui.cancel': ui([tone(440, 300, 0.14)]),
  'ui.invalid': ui([tone(180, 140, 0.18, 0, 'square', 0.15)]),
  'ui.reward': ui([tone(784, 0, 0.12), tone(988, 0, 0.12, 0.1), tone(1319, 0, 0.3, 0.2)]),
  'ui.learn': ui([tone(523, 1047, 0.35, 0, 'triangle')]),
  'ui.levelup': ui([tone(523, 0, 0.14), tone(659, 0, 0.14, 0.12), tone(784, 0, 0.14, 0.24), tone(1047, 0, 0.4, 0.36)]),
  'ui.turn': ui([tone(392, 0, 0.1, 0, 'triangle'), tone(587, 0, 0.2, 0.09, 'triangle')]),
  'ui.combatend': ui([tone(392, 0, 0.3, 0, 'triangle'), tone(523, 0, 0.5, 0.15, 'triangle')]),
  'ui.join': ui([tone(440, 660, 0.2)]),
  'ui.leave': ui([tone(660, 440, 0.2)])
};
