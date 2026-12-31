// Una familia por clase con lanzamiento, desplazamiento e impacto. Las habilidades comparten familia.
const sfx = synth => ({ channel: 'sfx', volume: 0.55, vary: { pitch: 0.05 }, limit: 3, synth });
const noise = (from, to, length, gain = 0.3, at = 0) => ({ wave: 'noise', from, to, length, gain, at });
const tone = (wave, from, to, length, gain = 0.2, at = 0) => ({ wave, from, to, length, gain, at });

const family = (name, cast, travel, impact) => ({
  [`magic.${name}.cast`]: sfx(cast),
  [`magic.${name}.travel`]: sfx(travel),
  [`magic.${name}.impact`]: sfx(impact)
});

export const MAGIC_SOUNDS = {
  // Distorsión espacial y pulsos.
  ...family('arcanista', [tone('sawtooth', 110, 660, 0.35, 0.12), tone('sine', 1320, 330, 0.3, 0.12)],
    [tone('sine', 420, 900, 0.22, 0.18)], [tone('sine', 900, 80, 0.4, 0.3), noise(2400, 200, 0.25)]),
  // Aura, rugidos y golpes.
  ...family('barbaro', [tone('sawtooth', 130, 75, 0.45, 0.25), noise(350, 220, 0.4)],
    [noise(400, 900, 0.22)], [tone('sine', 120, 38, 0.4, 0.55), noise(900, 120, 0.25, 0.4)]),
  // Luz y vegetación.
  ...family('aruspice', [tone('sine', 440, 660, 0.5), tone('sine', 660, 990, 0.5, 0.12, 0.08)],
    [noise(2800, 3600, 0.22, 0.12)], [tone('triangle', 784, 1175, 0.45), noise(1500, 3000, 0.3, 0.12)]),
  // Elementos.
  ...family('conjurador', [noise(250, 2200, 0.4)], [noise(900, 1600, 0.22, 0.25)],
    [noise(3800, 150, 0.45, 0.5), tone('square', 160, 50, 0.3, 0.15)]),
  // Resonancias, cristales y espíritus.
  ...family('evocador', [tone('sine', 523, 1568, 0.45, 0.14), tone('sine', 529, 1560, 0.45, 0.14)],
    [tone('sine', 1568, 1046, 0.22, 0.12)], [tone('triangle', 2093, 1976, 0.5, 0.16), tone('sine', 311, 233, 0.5)]),
  // Mecanismos y energía.
  ...family('encantador', [...[0, 0.08, 0.16].map(at => tone('square', 260, 190, 0.05, 0.12, at))],
    [tone('sawtooth', 300, 700, 0.2, 0.12)], [tone('square', 700, 100, 0.25, 0.2), noise(3000, 1200, 0.15)]),
  // Ecos y transformaciones.
  ...family('mistico', [tone('triangle', 330, 440, 0.2), tone('triangle', 330, 440, 0.2, 0.1, 0.18)],
    [tone('sine', 660, 330, 0.22, 0.14)], [tone('sine', 392, 196, 0.3, 0.25), tone('sine', 392, 196, 0.3, 0.1, 0.22)])
};
