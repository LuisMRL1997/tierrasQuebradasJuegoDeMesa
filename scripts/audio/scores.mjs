const world = [
  {
    name: 'menu', title: 'La grieta en el horizonte', bpm: 91, meter: 4, key: 50,
    lead: ['horn', 'celesta', 'flute', 'horn'], bed: 'strings', pulse: 'harp', rhythm: 'march',
    themes: ['rift', 'lantern', 'gear', 'rift'],
    harmony: ['i bVI III v i iv bII V', 'III bVII iv i bVI III iv V',
      'iv bII i bVI iv i bII V', 'i bVI III v iv bVI bII V']
  },
  {
    name: 'creator', title: 'Atlas de posibilidades', bpm: 68, meter: 3, key: 55,
    lead: ['celesta', 'flute', 'harp', 'celesta'], bed: 'pad', pulse: 'harp', rhythm: 'still',
    themes: ['lantern', 'rift', 'lantern', 'rift'],
    harmony: ['I VI IV I ii IV VI V', 'VI IV I V VI ii IV V',
      'IV I ii VI IV II ii V', 'I VI IV I ii IV bVII V']
  },
  {
    name: 'safe', title: 'Brasas en el refugio', bpm: 81, meter: 4, key: 53,
    lead: ['flute', 'harp', 'celesta', 'flute'], bed: 'strings', pulse: 'harp', rhythm: 'still',
    themes: ['lantern', 'lantern', 'rift', 'lantern'],
    harmony: ['I IV I VI ii IV I V', 'IV I VI IV ii I IV V',
      'VI I IV II ii VI IV V', 'I IV VI I ii IV I V']
  },
  {
    name: 'exploration-default', title: 'Senderos del éter', bpm: 95, meter: 4, key: 51,
    lead: ['flute', 'horn', 'celesta', 'flute'], bed: 'strings', pulse: 'harp', rhythm: 'trail',
    themes: ['rift', 'gear', 'lantern', 'rift'],
    harmony: ['i bVII III iv i bVI iv V', 'III IV i bVII III bVI iv V',
      'iv III bVI i iv bVII bII V', 'i bVII III iv bVI III iv V']
  },
  {
    name: 'exploration-cazal', title: 'Adoquines y chimeneas', bpm: 112, meter: 5, key: 52,
    lead: ['reed', 'celesta', 'horn', 'reed'], bed: 'strings', pulse: 'pluck', rhythm: 'clock',
    themes: ['gear', 'lantern', 'rift', 'gear'],
    harmony: ['i iv i II bII iv bVI V', 'III VI bII V III bVII iv V',
      'iv i bII V iv bVI i V', 'i iv II bII i III bVI V']
  },
  {
    name: 'exploration-interior', title: 'El almacén sin luz', bpm: 68, meter: 3, key: 49,
    lead: ['pluck', 'celesta', 'reed', 'pluck'], bed: 'pad', pulse: 'pluck', rhythm: 'machine',
    themes: ['gear', 'rift', 'gear', 'rift'],
    harmony: ['i bII i v iv i bII V', 'bII iv i bVI bII i iv V',
      'v bVI i bII iv i bII V', 'i bII iv i bVI v bII V']
  },
  {
    name: 'exploration-sewers', title: 'Bajo el nivel del agua', bpm: 98, meter: 5, key: 47,
    lead: ['reed', 'celesta', 'flute', 'reed'], bed: 'organ', pulse: 'harp', rhythm: 'drip',
    themes: ['rift', 'gear', 'lantern', 'rift'],
    harmony: ['i bII i iv i v bII i', 'bII i bVI iv bII i v V',
      'iv bII v i iv bVI bII V', 'i bII i iv v bVI bII i']
  },
  {
    name: 'exploration-mafia', title: 'Detrás de la puerta roja', bpm: 87, meter: 4, key: 48,
    lead: ['reed', 'pluck', 'celesta', 'reed'], bed: 'strings', pulse: 'pluck', rhythm: 'threat',
    themes: ['gear', 'rift', 'gear', 'lantern'],
    harmony: ['i i bII V i iv bII V', 'iv i bVI V iv bII i V',
      'bVI iv bII i bVI iv bII V', 'i i iv V bVI i bII V']
  },
  {
    name: 'narrative', title: 'Lo que queda entre mundos', bpm: 72, meter: 4, key: 54,
    lead: ['celesta', 'flute', 'horn', 'celesta'], bed: 'pad', pulse: 'harp', rhythm: 'still',
    themes: ['lantern', 'rift', 'lantern', 'rift'],
    harmony: ['i III bVI i iv III bII V', 'III bVII IV III VI IV ii V',
      'iv bVI III i iv III bII V', 'i III bVI iv i bVI bII V']
  }
];

const battles = [
  {
    name: 'combat-default', title: 'Acero sobre piedra', bpm: 102, meter: 4, key: 50,
    lead: ['horn', 'reed', 'strings', 'horn'], bed: 'strings', pulse: 'strings', rhythm: 'fight',
    themes: ['gear', 'rift', 'lantern', 'rift'],
    harmony: ['i i bVI bVII i iv bII V', 'III bVII i iv bVI III iv V',
      'iv i bII V iv i bVI V', 'i i bVI bVII iv bVI bII V']
  },
  {
    name: 'combat-boss', title: 'La máquina sin nombre', bpm: 125, meter: 6, key: 45,
    lead: ['horn', 'organ', 'reed', 'horn'], bed: 'organ', pulse: 'strings', rhythm: 'siege',
    themes: ['rift', 'gear', 'lantern', 'rift'],
    harmony: ['i bII i v bVI iv bII V', 'iv bII i V iv i bVI V',
      'bVI i bII v bVI iv bII V', 'i bII v i iv bVI bII V']
  }
];

const outcomes = [
  { name: 'victory', title: 'El precio de la aurora', bpm: 92, meter: 4, key: 50,
    lead: 'horn', theme: 'rift', harmony: 'i IV V I', bed: 'strings', pulse: 'harp' },
  { name: 'defeat', title: 'La última lámpara', bpm: 68, meter: 3, key: 50,
    lead: 'celesta', theme: 'gear', harmony: 'i bVI iv i', bed: 'pad', pulse: 'harp' }
];

export const scores = [
  ...world.map(score => ({ ...score, loop: true })),
  ...battles.map(score => ({ ...score, loop: true })),
  { ...battles[0], name: 'combat-intense', title: 'Acero sobre piedra · asedio', loop: true, stem: true },
  ...outcomes.map(score => ({ ...score, loop: false }))
];
