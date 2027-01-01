import { tickSnakeVenom } from './snake-venom.mjs'
// Alteraciones de estado, cargas temporales y orden de resolución por turno.
export function immune31(unit) {
  return !!(unit?.sleep31 || unit?.divine31 || unit?.final31)
}

export function vineBound(unit) {
  return !!Object.keys(unit?.bindingVines || {}).length
}

export function evImmobile(unit) {
  return vineBound(unit) || Object.keys(unit.evPrison || {}).length > 0 || !!unit.evLance
}

export function evAnchor(unit) {
  return !!unit.divine31 || !!unit.evAnchor
}

export function normMax(unit, key) {
  return Math.max(0, ...Object.values(unit?.[key] || {}).map(value =>
    typeof value === 'number' ? value : 0))
}

export function normSet(unit, key, owner, value) {
  (unit[key] ??= {})[owner.id] = value
}

export function clawCount(unit) {
  return Object.values(unit.claws || {}).reduce((sum, charge) => sum + charge.count, 0)
}

export function greatClawCount(unit) {
  return Object.values(unit.greatClaws || {}).reduce((sum, charge) => sum + charge.count, 0)
}

export function endHero62(hero) {
  if (hero.progress63) {
    hero.marks63 = (hero.marks63 || 0) + 2
    hero.progress63--
  }
  for (const key of ['debt', 'daze', 'gravity', 'stunned', 'mute', 'disarm',
    'flare', 'prison', 'mort', 'wither', 'tear']) {
    const field = key + '62'
    if (hero[field] && !--hero[field]) delete hero[field]
  }
  delete hero.taunt62
  delete hero.lock62
}

export function createCombatStatus(context, {
  alive, damage, restore, log, talRank, earthRank, evRank, trait62,
  distance, evTick, airEnemyTick, burn44, tick40, rendTick, radEnd,
  conjurerBurnEnd, wildEndEffects, distProgress, evEndEffects,
  tick63, wear62, mine62
}) {
  function calmValue(enemy) {
    return Math.max(0, ...Object.entries(enemy.calm || {})
      .filter(([id]) => context.state.party.some(p => p.id === id && alive(p)))
      .map(([, value]) => value))
  }

  function addRejuv(owner, target, count = 1) {
    if (!alive(target)) return
    target.rejuv ??= []
    for (let i = 0; i < count; i++) target.rejuv.push({ owner: owner.id })
    log(target.name + ' gana ' + count + ' carga(s) de Rejuvenecimiento.')
  }

  function expireRejuv(owner) {
    for (const target of context.state.party) {
      target.rejuv = (target.rejuv || []).filter(charge => charge.owner !== owner.id)
    }
  }

  function addRenew(owner, target) {
    if (!alive(target)) return
    target.renew ??= []
    const rank = talRank(owner, 'renew')
    const cap = Math.max(1, rank)
    const charges = target.renew.filter(charge => charge.owner === owner.id)
    if (charges.length >= cap) return
    target.renew.push({ owner: owner.id, heal: owner.level + (rank >= 2 ? 1 : 0) })
    log(target.name + ' gana una carga de Renovar.')
  }

  function renewEnd(target) {
    const charges = target.renew || []
    target.renew = []
    if (!charges.length) return
    for (const charge of charges) {
      const healed = restore(target, charge.heal)
      if (healed) log(target.name + ' · Renovar: +' + healed + ' PS.')
    }
  }

  function addClaw(owner, target) {
    const rank = talRank(owner, 'claw')
    if (!rank || !alive(target)) return
    target.claws ??= {}
    const charge = target.claws[owner.id] ??= { count: 0, level: owner.level || 1 }
    if (charge.count >= rank + 1) return
    charge.count++
    charge.level = owner.level || 1
    log(owner.name + ' · Arañazo: ' + target.name + ' acumula ' + charge.count +
      '/' + (rank + 1) + ' cargas.')
  }

  function addGreatClaw(owner, target) {
    if (!talRank(owner, 'greatclaw') || !alive(target)) return
    target.greatClaws ??= {}
    const charge = target.greatClaws[owner.id] ??= { count: 0, level: owner.level || 1 }
    charge.count++
    charge.level = owner.level || 1
    log(owner.name + ' · Gran zarpa: ' + target.name + ' acumula ' + charge.count + ' Zarpazo.')
  }

  function resolveBaseEnemyEffects(target) {
    if (target.inhibit44 > 0) target.inhibit44--
    burn44(target)
    tick40(target)
    delete target.disarmed26
    if (target.baChallenge && --target.baChallenge.turns <= 0) delete target.baChallenge
    rendTick(target)
    delete target.baKicked
    delete target.baWeak
    delete target.surfSlow
    delete target.spFearMove
    radEnd(target)
    conjurerBurnEnd(target)
    target.earthTaunt = null
    if (target.sealed) target.sealed--
    const greatCharges = target.greatClaws || {}
    target.greatClaws = {}
    const charges = target.claws || {}
    target.claws = {}
    if (!alive(target)) return
    for (const charge of Object.values(charges)) {
      if (!alive(target)) break
      const dealt = damage(target, charge.count * charge.level)
      log(target.name + ' · Arañazo ×' + charge.count + ': recibe ' + dealt +
        ' daño al final de su turno.')
    }
    for (const charge of Object.values(greatCharges)) {
      if (!alive(target)) break
      const dealt = damage(target, 2 * charge.count * charge.level)
      log(target.name + ' · Zarpazo ×' + charge.count + ': recibe ' + dealt +
        ' daño al final de su turno.')
    }
  }

  function clawEnd(enemy) {
    // Gravedad precedía al resto de la cadena; la limpieza exterior continúa
    // incluso si la resolución base termina anticipadamente por muerte.
    if (enemy.acGravity) {
      const gravity = enemy.acGravity
      delete enemy.acGravity
      const movement = gravity.travel ?? distance(enemy, gravity)
      if (alive(enemy)) evTick(enemy, movement ? movement * gravity.damage : gravity.still, 'Gravedad')
    }
    if(enemy.equipmentBleed){
      if(alive(enemy))evTick(enemy,enemy.equipmentBleed.power,'Desgarro');
      if(--enemy.equipmentBleed.turns<=0)delete enemy.equipmentBleed;
    }
    airEnemyTick(enemy, 'end')
    resolveBaseEnemyEffects(enemy)
    enemy.airDaze = 0
    enemy.airWeak = 0
    wildEndEffects(enemy)
    tickSnakeVenom(enemy, { alive, damage: context.damage, log: context.log })
    distProgress(enemy)
    evEndEffects(enemy)
    if (enemy.evLance) delete enemy.evLance
    if (enemy.frostChill > 0) {
      enemy.frostChill--;
      if (!enemy.frostChill) delete enemy.frostChill;
    }
    if (enemy.acForceDebuff && --enemy.acForceDebuff.turns <= 0) delete enemy.acForceDebuff
  }

  function earthControl(target, key, count) {
    if (target.divine31 || !alive(target)) return false
    const rank = earthRank(target, 'earthUnbroken')
    if ((key === 'stun' || key === 'airDaze') && rank && (target.earthControlUsed || 0) < rank) {
      target.earthControlUsed = (target.earthControlUsed || 0) + 1
      log(target.name + ' · Inquebrantable: ignora ' +
        (key === 'stun' ? 'Aturdimiento' : 'Atontamiento') + '.')
      return false
    }
    target[key] = Math.max(target[key] || 0, count)
    return true
  }

  function evCrystals(owner, target, count) {
    if (!alive(target)) return
    const cap = 3 + Number(evRank(owner, 'evOverload') > 0)
    const crystal = target.evCrystal ??= { owner: owner.id, count: 0, cap }
    crystal.cap = Math.max(crystal.cap, cap)
    crystal.count = Math.min(crystal.cap, crystal.count + count)
    crystal.owner = owner.id
    log(target.name + ' · Cristales ×' + crystal.count + '.')
  }

  function evMist(owner, target, count) {
    if (!alive(target)) return false
    target.evMist = (target.evMist || 0) + count
    const limit = 5 - evRank(owner, 'evDeepMist')
    if (target.evMist >= limit) {
      target.evMist -= limit
      target.stun = Math.max(target.stun || 0, 1)
      log(target.name + ' queda aturdido por Entumecimiento espiritual.')
      return true
    }
    return false
  }

  function burn63(target, count = 1) {
    if (alive(target) && !immune31(target)) {
      target.burn62 = { n: Math.max(count, target.burn62?.n || 0), left: 2 }
    }
  }

  function venom63(target, enemy) {
    if (alive(target) && !immune31(target)) {
      target.venom63 = { n: Math.max(1 + trait62(enemy, 'Toxicidad'), target.venom63?.n || 0), left: 2 }
    }
  }

  function beginHero62(hero) {
    tick63(hero)
    if (!alive(hero)) return
    if (hero.break62) {
      wear62(hero)
      hero.break62--
    }
    if (hero.burn62) {
      damage(hero, hero.burn62.n)
      if (!--hero.burn62.left) delete hero.burn62
    }
    if (hero.prison62) damage(hero, 1)
    if (hero.numb62 >= 5) {
      hero.debt62 = 1
      hero.numb62 -= 5
    }
    if (hero.heavy62 || hero.debt62) {
      hero.actions = Math.max(Math.min(1, hero.actions),
        hero.actions - Number(!!hero.heavy62) - Number(!!hero.debt62))
    }
    if (hero.stunned62) {
      hero.actions = 0
      log(hero.name + ' pierde el turno por Derribar.')
    }
    mine62(hero)
  }

  function expireNormalization(owner) {
    if (!owner) return
    const state = context.state
    for (const target of [...state.party, ...state.enemies, ...state.fam]) {
      for (const key of ['normHeal', 'normWeak', 'normNull', 'normInterf']) {
        if (target[key]) delete target[key][owner.id]
      }
    }
  }

  return {
    calmValue, addRejuv, expireRejuv, addRenew, renewEnd, addClaw, addGreatClaw,
    clawEnd, earthControl, evCrystals, evMist, burn63, venom63, beginHero62,
    expireNormalization
  }
}

export function markCount(p){return Number.isSafeInteger(p.distortionMarks)&&p.distortionMarks>=0?p.distortionMarks:0}
