const TAU = 2 * Math.PI;
const tableSize = 4096;

const instruments = {
  choir: { partials: [1, .23, .46, .31, .07, .03, .04], attack: .34, release: .68,
    detune: .005, vibrato: .003, tremolo: .16 },
  glass: { partials: [1, .1, .32, .08, .16], attack: .28, release: .63,
    detune: .008, vibrato: .001, tremolo: .28 },
  drive: { partials: [1, .51, .52, .26, .28, .12, .13, .07, .03], attack: .033, release: .13,
    detune: .0028, vibrato: .003, tremolo: .12, bloom: true },
  pulse: { partials: [1, .36, .21, .025, .075], attack: .025, release: .17,
    detune: .001, tremolo: .19 },
  strings: { partials: [1, .56, .38, .18, .14, .09, .06, .045], attack: .15, release: .36,
    detune: .0031, vibrato: .0019, tremolo: .14 },
  horn: { partials: [1, .60, .37, .12, .07, .035], attack: .10, release: .29,
    detune: .001, vibrato: .0012, bloom: true, tremolo: .10 },
  flute: { partials: [1, .15, .13, .025], attack: .13, release: .25,
    vibrato: .003, tremolo: .11, noise: .024 },
  reed: { partials: [1, .14, .39, .06, .13, .035, .07], attack: .09, release: .34,
    vibrato: .0021, tremolo: .10, noise: .015 },
  pad: { partials: [1, .24, .12, .05, .05], attack: .42, release: .72,
    detune: .0038, vibrato: .0014, tremolo: .19 },
  organ: { partials: [1, .31, .23, .15, .07, .12, .015, .045], attack: .24, release: .56,
    detune: .0013, tremolo: .09 },
  bass: { partials: [1, .48, .18, .10, .05], attack: .13, release: .36,
    detune: .0017, tremolo: .06 }
};

const struck = {
  piano: { attack: .005, tail: .98, modes: [[1, 1, 2.8], [2, .47, 4], [3.002, .27, 6], [4.012, .15, 9]] },
  guitar: { attack: .005, tail: .66, modes: [[1, .85, 3.7], [2, .55, 6], [3, .34, 8], [5, .23, 14]], noise: .03 },
  bell: { attack: .01, tail: 1.6, modes: [[1, .85, 2.1], [2.01, .29, 3.5], [2.76, .21, 5], [5.42, .17, 8]] },
  kick: { attack: .006, tail: .38, modes: [[1, 1, 11], [2, .19, 31]], noise: .06, bend: 33 },
  snare: { attack: .003, tail: .25, modes: [[2.3, .44, 25], [5.9, .11, 45]], noise: .95 },
  celesta: { attack: .009, tail: 1.25, modes: [[1, 1, 2.4], [2, .20, 3.8], [3.99, .23, 6], [6.73, .10, 11]] },
  harp: { attack: .007, tail: .90, modes: [[1, 1, 4.2], [2, .42, 6], [3, .24, 8], [4.01, .10, 11]] },
  pluck: { attack: .008, tail: .51, modes: [[1, .9, 7], [2, .57, 10], [3, .34, 16], [4.03, .26, 22]] },
  drum: { attack: .008, tail: .62, modes: [[1, 1, 8], [1.47, .48, 14], [2.13, .31, 20], [4.2, .09, 30]], noise: .18, bend: 9 },
  wood: { attack: .003, tail: .20, modes: [[5.7, .86, 35], [9.3, .45, 53], [17.6, .27, 71]], noise: .20 },
  metal: { attack: .004, tail: .54, modes: [[9.1, .7, 14], [12.7, .59, 20], [18.66, .27, 31], [31.3, .25, 34]], noise: .17 },
  drop: { attack: .005, tail: .64, modes: [[1.51, .73, 12], [2.82, .47, 20], [4.41, .29, 21]], bend: -19 }
};

function wavetable(partials, brightness = 1) {
  const scale = partials.reduce((sum, amplitude) => sum + amplitude, 0) ** .55;
  return Float32Array.from({ length: tableSize + 1 }, (_, i) => {
    const phase = TAU * i / tableSize;
    return partials.reduce((sum, amplitude, harmonic) =>
      sum + Math.sin(phase * (harmonic + 1)) * amplitude * brightness ** harmonic, 0) / scale;
  });
}

const tables = Object.fromEntries(Object.entries(instruments).map(([name, instrument]) =>
  [name, { full: wavetable(instrument.partials), soft: instrument.bloom ? wavetable(instrument.partials, .5) : null }]));

function readTable(table, phase) {
  const index = phase | 0;
  return table[index] + (table[index + 1] - table[index]) * (phase - index);
}

function shape(amount) {
  const t = Math.max(0, Math.min(1, amount));
  return t * t * (3 - 2 * t);
}

function noiseGenerator(seed) {
  let state = seed;
  let previous = 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) | 0;
    previous = .42 * previous + state / 2147483648 * .58;
    return previous;
  };
}

function sustained(event, rate, frequency, instrument, seed) {
  const { length, voice } = event;
  const attack = Math.min(instrument.attack, length * .48);
  const { full, soft } = tables[voice];
  const frames = Math.ceil((length + instrument.release) * rate);
  const buffer = new Float32Array(frames);
  const step = frequency * tableSize / rate;
  const secondStep = step * (1 + (instrument.detune ?? 0));
  const vibrato = instrument.vibrato ?? 0;
  const makeNoise = noiseGenerator(seed);
  let phase = 0;
  let second = tableSize * .19;
  for (let i = 0; i < frames; i++) {
    const time = i / rate;
    const swell = shape(time / attack);
    const envelope = swell * shape(1 - (time - length) / instrument.release);
    const motion = 1 + Math.sin(time * TAU * 4.6) * vibrato * swell;
    phase = (phase + step * motion) % tableSize;
    let sample = readTable(full, phase);
    if (soft) sample = sample * swell + readTable(soft, phase) * (1 - swell);
    if (instrument.detune) {
      second = (second + secondStep / motion) % tableSize;
      sample = sample * .76 + readTable(full, second) * .24;
    }
    if (instrument.noise) sample += makeNoise() * instrument.noise;
    const expression = 1 - instrument.tremolo * (.5 + .5 * Math.cos(time * TAU * 2.1));
    buffer[i] = sample * envelope * expression;
  }
  return buffer;
}

function percussive(event, rate, frequency, instrument, seed) {
  const tail = Math.min(instrument.tail, event.length * .60 + instrument.tail * .52);
  const duration = event.length * .48 + tail;
  const buffer = new Float32Array(Math.ceil(duration * rate));
  const generateNoise = noiseGenerator(seed);
  const modes = instrument.modes.filter(([ratio]) => ratio * frequency < rate * .46);
  for (let i = 0; i < buffer.length; i++) {
    const time = i / rate;
    const pitch = frequency * time + (instrument.bend ?? 0) * (1 - Math.exp(-time * 29)) / 29;
    let sample = 0;
    for (const [ratio, level, decay] of modes) {
      sample += Math.sin(TAU * pitch * ratio) * level * Math.exp(-time * decay);
    }
    if (instrument.noise) sample += generateNoise() * instrument.noise * Math.exp(-time * 54);
    buffer[i] = sample * shape(time / instrument.attack) * shape((duration - time) / .13) * .69;
  }
  return buffer;
}

export function renderVoice(event, rate, seed) {
  const frequency = 440 * 2 ** ((event.midi - 69) / 12);
  return instruments[event.voice]
    ? sustained(event, rate, frequency, instruments[event.voice], seed)
    : percussive(event, rate, frequency, struck[event.voice], seed);
}
