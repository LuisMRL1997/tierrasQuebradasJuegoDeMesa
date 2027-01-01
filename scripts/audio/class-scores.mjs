// Each hook lists [bar, beat fraction, semitones above the tonic, beats held].
const identities = {
  arcanista: {
    titles: ['Cartografía del vacío', 'El Cántico de la Materia Oscura', 'Meridiano imposible'],
    key: 52, bpm: [78, 86, 76], meter: [4, 4, 4], bars: [48, 76],
    hook: [[0, .08, 0, 1.4], [0, .5, 11, 1.5], [1, .06, 7, .9], [1, .35, 9, .9], [1, .68, 2, 1.2]],
    harmony: [['m9 bVImaj7 IVsus bVIIadd', 'bIIImaj7 IVsus Im bVImaj7', 'bIImaj7 m9 bIIImaj7 V7'],
      ['Im bIImaj7 bVImaj7 V7', 'm9 IVsus bVIIadd bIImaj7', 'bVImaj7 bVIIadd bIIImaj7 V7']],
    bands: [['glass', 'choir', 'celesta', 'strings', 'pulse'], ['glass', 'strings', 'pulse', 'choir', 'pulse']],
    grooves: [[[0, 'kick', .09], [.73, 'metal', .045]],
      [[0, 'kick', .28], [.23, 'metal', .08], [.38, 'kick', .21], [.52, 'snare', .16], [.76, 'kick', .25], [.89, 'metal', .1]]]
  },
  conjurador: {
    titles: ['La raíz del trueno', 'Pacto de las nueve fuerzas', 'Piedra primordial'],
    key: 50, bpm: [88, 112, 84], meter: [6, 4, 4], bars: [36, 64],
    hook: [[0, .02, 0, .8], [0, .21, 3, .55], [0, .38, 7, .8], [0, .68, 5, .95], [1, .15, 10, .75], [1, .53, 7, 1.4]],
    harmony: [['Im bVIIadd bVImaj7 Im', 'bIIImaj7 bVIIadd IVsus Im', 'bVImaj7 bIImaj7 bVIIadd V7'],
      ['Im Im bVImaj7 bVIIadd', 'bIImaj7 Im bVImaj7 V7', 'bIIImaj7 bVIIadd IVsus V7']],
    bands: [['reed', 'strings', 'guitar', 'choir', 'bass'], ['drive', 'strings', 'drive', 'horn', 'bass']],
    grooves: [[[0, 'drum', .2], [.34, 'wood', .11], [.67, 'drum', .13], [.83, 'wood', .08]],
      [[0, 'kick', .27], [.25, 'snare', .2], [.42, 'kick', .2], [.5, 'metal', .09], [.63, 'kick', .23], [.75, 'snare', .23]]]
  },
  barbaro: {
    titles: ['La senda del juramento', 'Bajo el peso del cielo', 'Juramento de hierro'],
    key: 45, bpm: [75, 106, 78], meter: [3, 4, 4], bars: [56, 64],
    hook: [[0, 0, -5, 1.15], [0, .48, 0, 1.3], [1, .05, 2, .6], [1, .33, 3, 1], [1, .72, 0, .76]],
    harmony: [['Im bVImaj7 bIIImaj7 bVIIadd', 'Im IVm bVImaj7 Im', 'bVIIadd bIIImaj7 IVm V7'],
      ['Im bVIIadd Im bVImaj7', 'IVm Im bVIIadd V7', 'bVImaj7 bIIImaj7 IVm Im']],
    bands: [['reed', 'strings', 'pluck', 'choir', 'bass'], ['horn', 'strings', 'pluck', 'choir', 'bass']],
    grooves: [[[0, 'drum', .19], [.68, 'wood', .08]],
      [[0, 'drum', .41], [.18, 'wood', .12], [.38, 'drum', .23], [.53, 'drum', .30], [.81, 'wood', .19]]]
  },
  aruspice: {
    titles: ['La luz que germina', 'Liturgia del alba', 'Semilla de luz'],
    key: 55, bpm: [76, 98, 72], meter: [4, 3, 4], bars: [44, 72],
    hook: [[0, .06, 4, .95], [0, .34, 9, 1.28], [0, .72, 11, .8], [1, .08, 14, 1.55], [1, .56, 12, 1.3]],
    harmony: [['I6 IVmaj7 vi7 Vsus', 'ii7 V7 I6 IVmaj7', 'vi7 ii7 IVmaj7 Vsus'],
      ['I6 ii7 IVmaj7 V7', 'vi7 IVmaj7 I6 Vsus', 'ii7 V7 vi7 IVmaj7']],
    bands: [['flute', 'choir', 'harp', 'piano', 'bass'], ['strings', 'choir', 'harp', 'flute', 'bass']],
    grooves: [[[.49, 'wood', .036]], [[0, 'drum', .16], [.35, 'wood', .062], [.69, 'drum', .1]]]
  },
  evocador: {
    titles: ['El teatro invisible', 'Concierto para un espectro', 'La última tramoya'],
    key: 53, bpm: [83, 120, 81], meter: [4, 4, 4], bars: [48, 68],
    hook: [[0, .15, 0, .52], [0, .32, 6, .44], [0, .55, 7, .68], [0, .76, 3, .68],
      [1, .1, 8, 1], [1, .52, 2, .6], [1, .75, 3, .82]],
    harmony: [['Im bIImaj7 bVImaj7 V7', 'bIIImaj7 IVm bVIIadd I6', 'IVm bVImaj7 bIImaj7 V7'],
      ['Im bVImaj7 bIIImaj7 V7', 'I6 bVIIadd IVmaj7 bIImaj7', 'IVm bVImaj7 Vsus V7']],
    bands: [['celesta', 'glass', 'guitar', 'reed', 'bass'], ['drive', 'strings', 'piano', 'choir', 'bass']],
    grooves: [[[0, 'kick', .12], [.25, 'snare', .09], [.75, 'snare', .11]],
      [[0, 'kick', .31], [.25, 'snare', .31], [.39, 'metal', .07], [.5, 'kick', .27], [.66, 'kick', .2], [.75, 'snare', .33]]]
  },
  encantador: {
    titles: ['Horizonte de latón', 'Máquinas en la frontera', 'El pistón y la estrella'],
    key: 48, bpm: [98, 122, 92], meter: [5, 5, 4], bars: [44, 56],
    hook: [[0, .04, 7, .58], [0, .2, 12, .82], [0, .49, 11, .46], [0, .65, 7, .64],
      [1, .04, 2, .74], [1, .37, 5, .83], [1, .7, 4, 1.06]],
    harmony: [['I6 bVIIadd IVmaj7 I6', 'ii7 IVmaj7 bIIImaj7 Vsus', 'vi7 bVImaj7 bVIIadd V7'],
      ['I6 bIIImaj7 IVsus bVIIadd', 'I6 bVImaj7 bVIIadd Vsus', 'ii7 bIIImaj7 IVmaj7 V7']],
    bands: [['horn', 'pad', 'guitar', 'drive', 'pulse'], ['horn', 'pad', 'drive', 'pulse', 'pulse']],
    grooves: [[[0, 'wood', .15], [.24, 'metal', .12], [.48, 'wood', .11], [.63, 'drum', .14], [.82, 'metal', .14]],
      [[0, 'kick', .32], [.18, 'metal', .19], [.39, 'snare', .17], [.59, 'wood', .21], [.68, 'kick', .23], [.8, 'metal', .17]]]
  },
  mistico: {
    titles: ['Geometría de un reflejo', 'La distancia entre mundos', 'Eco del umbral'],
    key: 47, bpm: [74, 108, 75], meter: [4, 4, 4], bars: [44, 64],
    hook: [[0, .07, 0, 1.55], [0, .59, 8, .84], [1, .03, 2, 1.34], [1, .48, 9, 1], [1, .83, 4, .66]],
    harmony: [['m9 bVImaj7 IVsus bIImaj7', 'bIIImaj7 m9 bVIIadd IVm', 'bIImaj7 IVm bVImaj7 Vsus'],
      ['Im bVImaj7 bIImaj7 IVsus', 'bVIIadd m9 bIIImaj7 bIImaj7', 'IVm bVImaj7 bVIIadd V7']],
    bands: [['glass', 'pad', 'piano', 'choir', 'bass'], ['strings', 'choir', 'pulse', 'horn', 'bass']],
    grooves: [[[0, 'drum', .12], [.68, 'drop', .08]],
      [[0, 'drum', .42], [.32, 'drum', .28], [.5, 'metal', .1], [.62, 'drum', .25], [.82, 'snare', .1]]]
  }
};

export const classScores = Object.entries(identities).flatMap(([cls, identity]) =>
  ['exploration', 'combat', 'motif'].map((kind, index) => ({
    ...identity, cls, kind, name: `class-${cls}-${kind}`, title: identity.titles[index],
    loop: index !== 2, bpm: identity.bpm[index], meter: identity.meter[index], count: identity.bars[index] ?? 3
  }))
);
