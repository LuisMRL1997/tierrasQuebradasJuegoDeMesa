// Metadatos inventados sobre claves reales del Bárbaro: solo sirven para probar el sistema.
export const EXAMPLE_METADATA = Object.freeze({
  skills: {
    strike: { categories: ['initialOffense', 'offense'] },
    charge: {
      categories: ['offense', 'mobility'],
      levels: [1, 3, 5],
      synergies: [{ when: { skill: 'knockdown' }, reason: 'Derriba justo después de cargar.' }]
    },
    knockdown: { categories: ['control'] },
    lowKick: {
      categories: ['control'],
      obsoletedBy: [{ when: { skill: 'knockdown' } }]
    },
    shout: {
      categories: ['support'],
      affinity: [{ when: { attribute: 5, min: 3 }, reason: 'Requiere una build con Espíritu.' }]
    },
    prepare: {
      categories: ['defense'],
      redundantWith: [{ when: { talent: 'baIra' } }]
    },
    disarm: {
      incompatibleWith: [{ when: { all: [{ skill: 'charge' }, { not: { offhand: ['none'] } }] } }]
    }
  },
  talents: {
    baStrength: { level: 2, affinity: [{ when: { weaponHands: 2 } }] },
    baIra: { synergies: [{ when: { category: 'offense', count: 2 } }] }
  }
});
