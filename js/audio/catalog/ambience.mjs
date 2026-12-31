// Ambientes declarativos: capas continuas («loops») y detalles esporádicos («scatter», en segundos).
const bed = (from, gain, filter = 'lowpass') =>
  ({ channel: 'ambience', volume: 1, limit: 1, synth: [{ wave: 'noise', from, length: 2, gain, filter }] });
const hum = (from, gain) =>
  ({ channel: 'ambience', volume: 1, limit: 1, synth: [{ wave: 'sine', from, length: 2, gain }] });
const detail = (synth, volume = 0.5) =>
  ({ channel: 'ambience', volume, limit: 1, vary: { pitch: 0.15, volume: 0.3 }, synth });
const tone = (wave, from, to, length, gain, at = 0) => ({ wave, from, to, length, gain, at });
const noise = (from, to, length, gain, at = 0) => ({ wave: 'noise', from, to, length, gain, at });

export const AMBIENCE_SOUNDS = {
  'amb.room': bed(260, 0.05),
  'amb.wind': bed(520, 0.09),
  'amb.machines': hum(55, 0.06),
  'amb.clock': detail([tone('square', 1400, 0, 0.02, 0.06), tone('square', 1100, 0, 0.02, 0.05, 0.5)], 0.35),
  'amb.creak': detail([tone('sawtooth', 130, 95, 0.3, 0.05)]),
  'amb.fire': detail([noise(2500, 1800, 0.03, 0.25), noise(3200, 2000, 0.02, 0.2, 0.11)]),
  'amb.factory': detail([tone('square', 90, 75, 0.12, 0.1), noise(400, 200, 0.2, 0.25, 0.14)]),
  'amb.whistle': detail([tone('sine', 620, 590, 0.9, 0.04)]),
  'amb.people': detail([tone('triangle', 240, 300, 0.12, 0.03), tone('triangle', 310, 250, 0.14, 0.03, 0.16)]),
  'amb.metal': detail([tone('square', 830, 800, 0.25, 0.03), tone('sine', 1240, 1200, 0.35, 0.03)]),
  'amb.gears': detail([0, 0.12, 0.24].map(at => tone('square', 320, 200, 0.04, 0.05, at))),
  'amb.drip': detail([tone('sine', 1300, 700, 0.08, 0.1)])
};

export const AMBIENCES = Object.freeze({
  office: { loops: ['amb.room'], scatter: [['amb.clock', 4, 8], ['amb.creak', 12, 28], ['amb.fire', 3, 9]] },
  streets: {
    loops: ['amb.wind', 'amb.machines'],
    scatter: [['amb.factory', 7, 18], ['amb.people', 9, 22], ['amb.whistle', 25, 50]]
  },
  warehouse: {
    loops: ['amb.room', 'amb.machines'],
    scatter: [['amb.metal', 8, 20], ['amb.gears', 10, 24], ['amb.creak', 10, 26]]
  },
  interior: { loops: ['amb.room'], scatter: [['amb.creak', 14, 30]] },
  cavern: { loops: ['amb.room'], scatter: [['amb.drip', 2, 7]] },
  outdoor: { loops: ['amb.wind'], scatter: [] }
});

export const SCENARIO_AMBIENCE = Object.freeze({
  'alveric-office': 'office',
  'cazal-streets': 'streets',
  'cazal-warehouse': 'warehouse',
  'academy-classroom': 'interior',
  vivienda: 'interior',
  alcantarillado: 'cavern',
  'cueva-natural': 'cavern',
  'desert-outpost': 'outdoor',
  'shipwreck-beach': 'outdoor',
  'asentamiento-improvisado': 'outdoor'
});
