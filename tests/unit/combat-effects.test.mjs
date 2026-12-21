import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCombatPeriodic, pendingBurn, putFireBurn } from '../../js/systems/combat-periodic.mjs'
import { endHero62, immune31 } from '../../js/systems/combat-status.mjs'
import { createCombatDispel } from '../../js/systems/combat-dispel.mjs'

test('las quemaduras antiguas numéricas conservan su duración y los nuevos registros se reemplazan por fuente', () => {
  const target = { immolation: { p0: 2, p1: { damage: 3, turns: 2 } } }
  assert.equal(pendingBurn(target), 8)
  putFireBurn(target, 'immolation', 'p0', 4, 2)
  assert.equal(pendingBurn(target), 14)
  assert.deepEqual(target.immolation.p0, { damage: 4, turns: 2 })
})

test('las marcas de daño periódico se restauran incluso cuando la resolución lanza un error', () => {
  const owner = { id: 'p0' }
  const previous = { id: 'p1' }
  const context = { state: { party: [owner] }, wildPoisonKiller: previous, wildPeriodic: false }
  const target = { hp: 10, wildPoison: { p0: { count: 2, power: 1 } } }
  const periodic = createCombatPeriodic(context, {
    alive: unit => unit.hp > 0,
    damage: () => {
      assert.equal(context.wildPeriodic, true)
      assert.equal(context.wildPoisonKiller.target, target)
      throw Error('fallo simulado')
    }
  })
  assert.throws(() => periodic.wildEndEffects(target), /fallo simulado/)
  assert.equal(context.wildPeriodic, false)
  assert.equal(context.wildPoisonKiller, previous)
  assert.deepEqual(target.wildPoison.p0, { count: 2, power: 1 })
})

test('al terminar el turno solo se reducen las duraciones previstas', () => {
  const hero = { progress63: 2, marks63: 1, stun: 3, mute62: 1, disarm62: 2, taunt62: 'e0', lock62: 'e0' }
  endHero62(hero)
  assert.deepEqual(hero, { progress63: 1, marks63: 3, stun: 3, disarm62: 1 })
  assert.equal(immune31({ root: 1 }), false)
  assert.equal(immune31({ divine31: true }), true)
})

function dispelFixture() {
  const logs = []
  const dispel = createCombatDispel({
    normEnemy: target => target.id.startsWith('e'),
    normRank: (_, key) => key === 'normRestore' ? 1 : 0,
    getStats: () => ({ fv: 10 }),
    distCount: target => Math.min(5, target.distortionMarks || 0),
    distOwner: id => ({ id }),
    distRank: (_, key) => key === 'distPersist' ? 1 : 0,
    distClamp: () => {},
    log: message => logs.push(message)
  })
  return { dispel, logs }
}

test('la purga mantiene prioridad por fuente, orden de escuelas y recuperación de FV', () => {
  const { dispel, logs } = dispelFixture()
  const hero = { id: 'p0', name: 'Héroe', fv: 5, immolation: { p1: 2, p2: 3 },
    distortionMarks: 1, distSources: ['p1'], evMist: 2, acSlow: 1 }
  const options = dispel.normEffectOptions(hero, true)
  assert.deepEqual(options.map(option => option.k),
    ['immolation:p1', 'immolation:p2', 'distortionMarks', 'evMist', 'acSlow'])
  assert.equal(options[0].label, 'Inmolación (p1)')
  assert.equal(dispel.normPurge({}, hero, ['acSlow', 'immolation:p2']), 2)
  assert.deepEqual(hero.immolation, { p1: 2 })
  assert.equal(hero.acSlow, undefined)
  assert.equal(hero.fv, 6)
  assert.match(logs[0], /Inmolación/)
  assert.match(logs[1], /Ralentizar/)
})

test('la resistencia a la purga de Disformidad se consume antes de eliminar una marca', () => {
  const { dispel } = dispelFixture()
  const enemy = { id: 'e0', name: 'Enemigo', distortionMarks: 2, distSources: ['p1', 'p1'] }
  assert.equal(dispel.distRemove(enemy), false)
  assert.equal(enemy.distortionMarks, 2)
  assert.equal(dispel.distRemove(enemy), true)
  assert.equal(enemy.distortionMarks, 1)
  assert.deepEqual(enemy.distSources, ['p1'])
})

test('la purga heredada del héroe limpia los efectos previstos y elimina una sola marca', () => {
  const { dispel } = dispelFixture()
  const hero = { id: 'p0', name: 'Héroe', distortionMarks: 2, distSources: ['p1', 'p2'],
    stun: 1, wildParasite: { damage: 2 }, distProgress: { p2: 1 }, evMist: 2 }
  dispel.conjPurge(hero)
  assert.equal(hero.stun, 0)
  assert.equal(hero.wildParasite, undefined)
  assert.equal(hero.distProgress, undefined)
  assert.equal(hero.distortionMarks, 1)
  assert.deepEqual(hero.distSources, ['p1'])
  assert.equal(hero.evMist, 2)
})
