import { chords, phrases } from './motifs.mjs';

const patterns = {
  still: [],
  trail: [[0, 'drum', .18], [.55, 'wood', .12], [.75, 'wood', .10]],
  march: [[0, 'drum', .28], [.36, 'wood', .12], [.52, 'drum', .18], [.77, 'metal', .12]],
  clock: [[0, 'wood', .25], [.2, 'metal', .14], [.4, 'wood', .18], [.6, 'drum', .25], [.8, 'metal', .14]],
  machine: [[.08, 'wood', .18], [.39, 'metal', .12], [.71, 'wood', .18], [.86, 'wood', .09]],
  drip: [[.15, 'drop', .19], [.66, 'drop', .14]],
  threat: [[0, 'drum', .22], [.32, 'wood', .09], [.69, 'drum', .14], [.86, 'metal', .08]],
  fight: [[0, 'drum', .37], [.24, 'wood', .19], [.38, 'metal', .14], [.51, 'drum', .25],
    [.65, 'wood', .17], [.77, 'drum', .18], [.89, 'wood', .14]],
  siege: [[0, 'drum', .42], [.17, 'wood', .18], [.34, 'metal', .24], [.50, 'drum', .35],
    [.67, 'metal', .15], [.76, 'wood', .16], [.84, 'drum', .24]]
};

const arpeggios = {
  still: [0, .29, .61], trail: [0, .27, .49, .76], march: [0, .39, .57, .77],
  clock: [0, .21, .42, .62, .81], machine: [.11, .39, .72], drip: [.29, .84],
  threat: [0, .17, .47, .72], fight: [0, .13, .25, .43, .53, .69, .81, .91],
  siege: [0, .16, .33, .50, .66, .83]
};

const dynamics = [.80, .92, .60, 1];
const roles = { reed: 1, celesta: 1, horn: 1, flute: 1, harp: .8, pluck: .75, strings: .9, organ: .75 };

function chordAt(key, symbol) {
  const [root, ...tones] = chords[symbol];
  return { root: key + (root > 7 ? root - 12 : root), tones };
}

function voiceChord({ root, tones }, key) {
  return tones.slice(1).map((tone, index) => {
    let note = root + tone;
    const low = key + [-1, 4, 9][index];
    while (note < low) note += 12;
    while (note >= low + 12) note -= 12;
    return note;
  });
}

function cadence(note, chord) {
  const wanted = ((note - chord.root) % 12 + 12) % 12;
  const tones = chord.tones.map(tone => tone % 12);
  if (tones.includes(wanted)) return note;
  for (const move of [-1, 1, -2, 2, -3, 3]) {
    if (tones.includes((wanted + move + 12) % 12)) return note + move;
  }
  return note;
}

export function arrange(score) {
  const beat = 60 / score.bpm;
  const measure = beat * score.meter;
  const events = [];
  const put = (voice, midi, start, length, level, pan) => {
    events.push({ voice, midi, start: start * measure, length: length * beat, level, pan });
  };
  if (!score.loop) {
    const harmony = score.harmony.split(' ').map(symbol => chordAt(score.key, symbol));
    const isVictory = score.name === 'victory';
    const downbeat = isVictory ? .015 : .07;
    for (const [bar, chord] of harmony.entries()) {
      put('bass', chord.root - 12, bar + downbeat, score.meter * .94, .28, 0);
      for (const [index, note] of voiceChord(chord, score.key).entries()) {
        put(score.bed, note, bar + downbeat + index * .03, score.meter * .84, .18, (index - 1) * .48);
      }
      for (const [index, tone] of chord.tones.entries()) {
        put(score.pulse, chord.root + tone + 12, bar + .12 + index * .16, .85, .15, .38);
      }
      if (isVictory && bar !== 1) put('drum', chord.root - 12, bar + downbeat, .75, .32, -.09);
    }
    for (const [bar, at, interval, duration] of phrases[score.theme]) {
      const note = score.key + 12 + interval;
      put(score.lead, bar >= 2 ? cadence(note, harmony[bar]) : note,
        bar + at * .84 + downbeat, duration, .36, -.18);
    }
    return { events, seconds: isVictory ? 11.7 : 11.6 };
  }

  if (score.stem) {
    for (const [section, progression] of score.harmony.entries()) {
      for (const [bar, symbol] of progression.split(' ').entries()) {
        const chord = chordAt(score.key, symbol);
        const time = section * 8 + bar;
        const offbeats = bar % 2 ? [.125, .375, .75] : [.125, .5, .875];
        for (const [index, at] of offbeats.entries()) {
          put('strings', chord.root + chord.tones[1 + index], time + at, .45, .25, -.42);
          put(index === 1 ? 'drum' : 'metal', chord.root - 12, time + at, .65, .24, .35);
        }
        if (bar % 2 === 0) put('horn', chord.root + 7, time + .45, 1.5, .19, .25);
      }
    }
    return { events, seconds: 32 * measure };
  }

  for (const [section, progression] of score.harmony.entries()) {
    const harmony = progression.split(' ').map(symbol => chordAt(score.key, symbol));
    const strength = dynamics[section];
    const start = section * harmony.length;
    const lead = score.lead[section];
    for (const [bar, chord] of harmony.entries()) {
      const time = start + bar;
      const light = section === 2 && bar % 2 === 1;
      put('bass', chord.root - 12, time, score.meter * .90, .23 * strength, 0);
      for (const [index, note] of voiceChord(chord, score.key).entries()) {
        put(score.bed, note, time + index * .023, score.meter * (light ? .72 : .94),
          (light ? .10 : .13) * strength, (index - 1) * .54);
      }
      if (!light) {
        for (const [index, at] of arpeggios[score.rhythm].entries()) {
          const figure = bar % 2 ? [0, 2, 1, 3, 1, 2, 0, 2] : [0, 1, 2, 1, 3, 2, 1, 2];
          put(score.pulse, chord.root + chord.tones[figure[index]] + (score.pulse === 'harp' ? 12 : 0),
            time + at, score.pulse === 'strings' ? .29 : .64, (index % 2 ? .10 : .16) * strength, .43);
        }
      }
      for (const [at, voice, gain] of patterns[score.rhythm]) {
        if (light && at > .35) continue;
        put(voice, chord.root - 12 + (voice === 'drop' ? 34 + bar % 3 * 3 : 0),
          time + (at + (bar % 2 ? .018 : 0)), .65, gain * strength, voice === 'drum' ? -.07 : -.39);
      }
    }
    const theme = phrases[score.themes[section]];
    for (const echo of [false, true]) {
      for (const [bar, at, interval, duration] of theme) {
        if (section === 2 && echo && (bar === 1 || bar === 2)) continue;
        const position = bar + (echo ? 4 : 0);
        const octave = (lead === 'reed' || lead === 'organ') && section !== 0 ? 7 : 12;
        const rawNote = score.key + octave + interval - (echo && bar < 2 ? 5 : 0);
        const note = bar >= 2 || echo ? cadence(rawNote, harmony[position]) : rawNote;
        const time = start + position + .018 + at * (echo ? .88 : 1);
        put(lead, note, time, Math.min(duration, (1 - at) * score.meter + .25),
          .36 * roles[lead] * strength * (echo ? .84 : 1), -.19);
        if (section === 3 && duration > 1.1) {
          put(score.rhythm === 'siege' ? 'strings' : 'celesta', note + 12, time + .075,
            duration * .67, .09, .48);
        }
      }
    }
  }
  return { events, seconds: 32 * measure };
}
