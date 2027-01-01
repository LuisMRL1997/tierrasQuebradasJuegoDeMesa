const chords = {
  Im: [0, 3, 7], m9: [0, 3, 7, 14], I6: [0, 4, 7, 9], ii7: [2, 3, 7, 10],
  bIImaj7: [1, 4, 7, 11], bIIImaj7: [3, 4, 7, 11], IVm: [5, 3, 7],
  IVmaj7: [5, 4, 7, 11], IVsus: [5, 5, 7, 14], Vsus: [7, 5, 7, 10], V7: [7, 4, 7, 10],
  vi7: [-3, 3, 7, 10], bVImaj7: [-4, 4, 7, 11], bVIIadd: [-2, 4, 7, 14]
};

const forms = {
  arcanista: [[0, 1, 0, 2, 1, 0], [0, 2, 0, 1, 2, 2, 0, 1]],
  conjurador: [[0, 1, 0, 2, 1, 0], [0, 1, 2, 0, 1, 0, 2, 0]],
  barbaro: [[0, 0, 1, 0, 2, 1, 0], [0, 2, 0, 1, 1, 2, 0, 0]],
  aruspice: [[0, 1, 2, 0, 1, 0], [0, 1, 0, 2, 1, 2, 0, 1, 0]],
  evocador: [[0, 1, 2, 1, 0, 2], [0, 0, 1, 2, 0, 1, 2, 1]],
  encantador: [[0, 1, 0, 2, 1, 0], [0, 1, 0, 2, 1, 2, 0]],
  mistico: [[0, 1, 2, 1, 2, 0], [0, 2, 1, 0, 2, 0, 1, 2]]
};
const registers = [0, -12, 12];
const winds = { conjurador: 'reed', barbaro: 'horn', evocador: 'reed', encantador: 'guitar', aruspice: 'piano' };
const elements = ['bell', 'drop', 'flute', 'drum', 'wood', 'celesta', 'pulse', 'guitar', 'glass'];

export function arrangeClass(score) {
  const { cls, count, key, meter, bpm, hook } = score;
  const combat = score.kind === 'combat';
  const motif = score.kind === 'motif';
  const beat = 60 / bpm;
  const measure = meter * beat;
  const mode = Number(combat);
  const form = forms[cls][mode];
  const harmony = score.harmony[mode].map(phrase => phrase.split(' ').map(symbol => chords[symbol]));
  const [lead, bed, pulse, counter, bass] = score.bands[mode];
  const events = [];
  const put = (voice, midi, time, length, level, pan = 0) =>
    events.push({ voice, midi, start: time * measure, length: length * beat, level, pan });

  for (let bar = 0; bar < count; bar++) {
    const section = Math.floor(bar * form.length / count);
    const passage = motif ? 0 : form[section];
    const [root, ...tones] = motif && bar === 2 ? harmony[0][0] : harmony[passage][bar % 4];
    const low = key + root;
    const phrase = bar % 4;
    const lift = (passage === 2 ? .79 : 1) * (section % 3 === 1 ? .83 : 1);
    const accent = phrase === 0 || phrase === 2;
    const beatGrid = combat && cls !== 'aruspice' ? [0, .21, .37, .56, .71, .85] :
      passage === 2 ? [.08, .48, .77] : [.02, .32, .61, .79];
    const fading = motif && bar === 2;
    put(bass, low - 12, bar, fading ? 1.8 : meter * (combat ? .42 : .91), .22 * lift);
    if (combat && !fading) {
      put(bass, low - 12 + (accent ? 0 : 7), bar + .53, meter * .34, .20 * lift);
    }
    for (const [i, note] of tones.entries()) {
      put(bed, low + note - (i === 0 ? 12 : 0), bar + .018 * i, fading ? 1.35 : meter * .89,
        .14 * lift, (i - 1) * .58);
      if (!motif && (passage === 1 || combat && accent)) {
        const support = cls === 'conjurador' ? 'choir' : cls === 'barbaro' ? 'strings' : counter;
        put(support, low + note - 12, bar + .27, meter * .57, .073 * lift, (1 - i) * .52);
      }
    }
    if (!fading) {
      for (const [i, time] of beatGrid.entries()) {
        const note = i === 0 ? 0 : tones[(i + phrase) % tones.length];
        const power = combat && cls === 'conjurador';
        const pulseNote = low + (power ? (i % 3 ? 0 : 7) : note + (i % 2 ? 12 : 0));
        put(pulse, pulseNote, bar + time, power ? .43 : .68, (i === 0 ? .14 : .1) * lift, i % 2 ? .37 : -.29);
        if (power && accent && i % 2 === 0) put('drive', pulseNote + 7, bar + time, .42, .095, -.55);
      }
      if (!motif) {
        for (const [time, voice, gain] of score.grooves[mode]) {
          if (passage === 2 && !accent && time > .3 && time < .6) continue;
          put(voice, voice === 'snare' ? 48 : low - 13, bar + time, .57, gain * lift, time > .5 ? .23 : -.21);
        }
        if (cls === 'conjurador' && phrase === 3) {
          const voice = elements[(section * 2 + Math.floor(bar / 4)) % elements.length];
          put(voice, low + (['drum', 'wood', 'drop'].includes(voice) ? -12 : 12), bar + .72, .78, .17, -.48);
        }
      }
    }
    const opening = phrase < 2;
    const statement = opening || combat && passage === 1;
    if (fading) {
      put(lead, key + 12, bar + .05, 1.4, .32, -.14);
    } else if (statement) {
      for (const [sourceBar, at, interval, held] of hook) {
        if (sourceBar !== phrase % 2) continue;
        const reflected = cls === 'mistico' && (passage > 0 || !opening);
        const semitone = reflected && passage === 2 ? 12 - interval : interval;
        const shift = motif || section === 0 ? 0 : registers[passage];
        const note = key + 12 + semitone + shift;
        const time = combat && cls !== 'aruspice' && at > .4 ? at - .065 : at;
        const length = held * (combat ? .75 : 1);
        put(lead, note, bar + time, length, .31 * lift, -.16);
        if (reflected && time < .73) put('glass', note + 12, bar + time + .21, length, .095, .62);
        if (combat && accent && time < .5 && cls !== 'evocador') {
          put(counter, note - 12, bar + time + .05, length, .115 * lift, .36);
        }
      }
    } else {
      const answer = winds[cls] ?? counter;
      const shape = passage === 1 ? [2, 0, 1] : [0, 2, 1];
      for (const [i, index] of shape.entries()) {
        put(answer, low + (tones[index] ?? 12) + (i === 0 ? 0 : 12), bar + .12 + i * .26,
          i === 2 ? 1.3 : .76, (.18 - i * .023) * lift, .42);
      }
    }
  }
  return { events, seconds: count * measure };
}
