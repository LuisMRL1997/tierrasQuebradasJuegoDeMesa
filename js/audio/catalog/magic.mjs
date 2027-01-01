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
    [tone('sine', 420, 900, 0.22, 0.18), tone('sine', 1260, 670, .17, .08)],
    [tone('sine', 900, 80, 0.4, 0.3), noise(2400, 200, 0.25)]),
  // Aura, rugidos y golpes.
  ...family('barbaro', [tone('sawtooth', 130, 75, 0.45, 0.25), noise(350, 220, 0.4)],
    [noise(400, 900, 0.22)], [tone('sine', 120, 38, 0.4, 0.55), noise(900, 120, 0.25, 0.4),
      tone('triangle', 145, 51, .21, .14, .12)]),
  // Luz y vegetación.
  ...family('aruspice', [tone('sine', 440, 660, 0.5), tone('sine', 660, 990, 0.5, 0.12, 0.08)],
    [noise(2800, 3600, 0.22, 0.12)], [tone('triangle', 784, 784, .38), tone('sine', 1175, 1175, .32, .15, .08),
      noise(1500, 3000, 0.3, 0.12)]),
  // Elementos.
  ...family('conjurador', [noise(250, 2200, 0.4), tone('triangle', 143, 290, .27, .15)], [noise(900, 1600, 0.22, 0.25)],
    [noise(3800, 150, 0.45, 0.5), tone('square', 160, 50, 0.3, 0.15)]),
  // Resonancias, cristales y espíritus.
  ...family('evocador', [tone('sine', 523, 1568, 0.45, 0.14), tone('sine', 529, 1560, 0.45, 0.14)],
    [tone('sine', 1568, 1046, 0.22, 0.12)], [tone('triangle', 2093, 1976, 0.5, 0.16), tone('sine', 311, 233, 0.5),
      tone('sine', 1497, 1476, .54, .08, .07)]),
  // Mecanismos y energía.
  ...family('encantador', [...[0, 0.08, 0.16].map(at => tone('square', 260, 190, 0.05, 0.12, at))],
    [tone('sawtooth', 300, 700, 0.2, 0.12)], [tone('square', 700, 100, 0.25, 0.2), noise(3000, 1200, 0.15),
      noise(4100, 2700, .07, .17, .13)]),
  // Ecos y transformaciones.
  ...family('mistico', [tone('triangle', 330, 440, 0.2), tone('triangle', 330, 440, 0.2, 0.1, 0.18)],
    [tone('sine', 660, 330, 0.22, 0.14)], [tone('sine', 392, 196, 0.3, 0.25), tone('sine', 392, 196, 0.3, 0.1, 0.22),
      tone('sine', 392, 196, .3, .045, .39)]),
  ...family('conjurador.fire', [noise(620, 2600, .27)], [noise(1700, 830, .24)],
    [noise(2950, 230, .33, .44), ...[0, .07, .16].map(at => noise(3800, 1900, .06, .16, at))]),
  ...family('conjurador.water', [tone('sine', 260, 590, .19), tone('sine', 220, 430, .14, .14, .08)],
    [tone('sine', 440, 970, .19, .18), noise(750, 1400, .16, .18)],
    [noise(1800, 520, .25), tone('sine', 360, 140, .23, .18)]),
  ...family('conjurador.air', [noise(800, 3100, .36, .22)], [noise(2900, 5200, .22, .28)],
    [noise(4300, 1100, .32, .32), tone('sine', 708, 510, .24, .1)]),
  ...family('conjurador.earth', [noise(270, 115, .31, .35), tone('triangle', 84, 62, .24)],
    [noise(140, 400, .22, .32)], [tone('sine', 101, 38, .38, .46), noise(950, 125, .34, .28)]),
  ...family('conjurador.wild', [tone('triangle', 355, 178, .19), noise(3500, 2400, .17, .22, .06)],
    [tone('square', 178, 245, .16, .09), noise(990, 530, .2, .17)],
    [noise(2750, 820, .19, .32), ...[.02, .11, .21].map(at => tone('triangle', 380, 220, .13, .14, at))]),
  ...family('conjurador.frost', [tone('sine', 1175, 1175, .26), tone('sine', 1761, 1761, .25, .11, .04)],
    [tone('sine', 2349, 1046, .2, .16)], [noise(5700, 2050, .13, .28), tone('triangle', 1397, 1397, .36, .14)]),
  ...family('conjurador.electric', [tone('sawtooth', 91, 310, .19, .18)],
    [noise(4900, 840, .09, .35), tone('square', 880, 375, .08, .11, .07)],
    [...[0, .052, .121].map(at => noise(6300, 1300, .065, .3, at)), tone('sawtooth', 194, 62, .24, .16)]),
  ...family('conjurador.normality', [tone('sine', 432, 432, .31), tone('sine', 648, 648, .29, .16, .02)],
    [tone('sine', 648, 432, .22)], [tone('sine', 864, 432, .29, .23), tone('sine', 216, 216, .32, .16)]),
  ...family('conjurador.distortion', [tone('sawtooth', 153, 92, .38, .17), tone('triangle', 156, 196, .31)],
    [tone('sawtooth', 330, 71, .25, .15)], [noise(1470, 115, .31, .29), tone('triangle', 186, 47, .4, .32)]),
  'magic.detail.drive': sfx([tone('square', 142, 480, .26, .16), noise(2900, 1700, .09, .17, .15)]),
  'magic.detail.echo': sfx([0, .13, .24].map((at, index) => tone('triangle', 455, 340, .18, .22 / (1 + index), at))),
  'magic.detail.device': sfx([noise(4800, 2200, .075, .22), tone('triangle', 523, 270, .12, .13, .065)])
};
