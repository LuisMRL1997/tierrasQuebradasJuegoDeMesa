// Procesamiento de efectos periódicos. El contexto conserva las marcas
// temporales del motor durante el daño recursivo y consulta la partida vigente.
import { resonanceBurst } from "./ether-innate-resonance.mjs";

export const FIRE_BURNS = ['immolation', 'incineration', 'phoenixBurn', 'ignition', 'arrivalBurn']

const BURN_LABELS = {
  immolation: 'Inmolación',
  incineration: 'Incinerar',
  phoenixBurn: 'León de fuego',
  ignition: 'Ignición',
  arrivalBurn: 'Ascua'
}

function burnData(burn) {
  return typeof burn === 'number' ? { damage: burn, turns: 1 } : burn
}

export function pendingBurn(target) {
  return FIRE_BURNS.reduce((sum, key) =>
    sum + Object.values(target[key] || {}).reduce((subtotal, burn) => {
      const value = burnData(burn)
      return subtotal + (value?.damage || 0) * (value?.turns || 0)
    }, 0), 0)
}

export function putFireBurn(target, key, ownerId, damage, turns) {
  target[key] ??= {}
  target[key][ownerId] = { damage, turns }
}

export function createCombatPeriodic(context, {
  alive, damage, log, woundTick, evTick, fireRank, fireSplash,
  wildRank, evOwner, evRank, distance, battleReward, evMastery=()=>0
}) {
  function radEnd(target) {
    if (target.bleedTurns > 0) target.bleedTurns--
    for (const id of Object.keys(target.bindingVines || {})) {
      if (--target.bindingVines[id] <= 0) delete target.bindingVines[id]
    }
    for (const [id, burn] of Object.entries(target.briarFire || {})) {
      woundTick(target, burn.power, 'Zarza ardiente')
      if (--burn.turns <= 0) delete target.briarFire[id]
    }
  }

  function conjurerBurnEnd(target) {
    for (const key of FIRE_BURNS) {
      const entries = Object.entries(target[key] || {})
      for (const [id, burn] of entries) {
        if (!alive(target)) break
        const value = burnData(burn)
        if (!value || value.turns <= 0) continue
        const previous = context.evSuppressStructureCharge
        context.evSuppressStructureCharge = true
        let dealt
        try {
          dealt = damage(target, value.damage)
        } finally {
          context.evSuppressStructureCharge = previous
        }
        if (value.turns > 1) {
          target[key][id] = { damage: value.damage, turns: value.turns - 1 }
        } else {
          delete target[key][id]
        }
        log(target.name + ' · ' + BURN_LABELS[key] + ': ' + dealt +
          ' daño al final de su turno.')
        const owner = context.state.party.find(p => p.id === id)
        const rank = fireRank(owner, 'flameMantle')
        if (dealt > 0 && rank && (key === 'immolation' || (key === 'incineration' && rank === 2))) {
          fireSplash(target, 1, 1, 'Manto de llamas')
        }
      }
    }
  }

  function wildEndEffects(target) {
    if (!alive(target)) return
    const poisonTypes = [
      ['wildPoison', 'Veneno', 'wildPoisonTicks'],
      ['wildBladePoison', 'Ponzoña', 'wildBladePoisonTicks'],
      ['wildDartPoison', 'Toxina de dardo', 'wildDartPoisonTicks']
    ]
    for (const [mapKey, label, ticksKey] of poisonTypes) {
      for (const [id, venom] of Object.entries(target[mapKey] || {})) {
        if (!alive(target)) break
        const owner = context.state.party.find(p => p.id === id)
        const previousKiller = context.wildPoisonKiller
        const previousPeriodic = context.wildPeriodic
        context.wildPoisonKiller = { id, target }
        context.wildPeriodic = true
        let dealt
        try {
          dealt = damage(target, venom.count * venom.power, target.armor || 0)
        } finally {
          context.wildPoisonKiller = previousKiller
          context.wildPeriodic = previousPeriodic
        }
        log(target.name + ' · ' + label + ' ×' + venom.count + ': ' + dealt + ' daño.')
        const ticks = target[ticksKey] ??= {}
        ticks[id] = (ticks[id] || 0) + 1
        venom.ticks = ticks[id]
        if (venom.ticks > wildRank(owner, 'wildPersist')) venom.count--
        if (venom.count <= 0) delete target[mapKey][id]
      }
      if (!alive(target)) break
    }
    if (alive(target) && target.wildParasite) {
      const parasite = target.wildParasite
      const previousPeriodic = context.wildPeriodic
      context.wildPeriodic = true
      try {
        const dealt = damage(target, parasite.damage, target.armor || 0)
        log(target.name + ' · Parásito: ' + dealt + ' daño.')
      } finally {
        context.wildPeriodic = previousPeriodic
      }
      delete target.wildParasite
    }
  }

  function evEndEffects(target) {
    if (!alive(target)) return
    if (target.evCrystal) {
      const crystal = target.evCrystal
      delete target.evCrystal
      const owner = evOwner(crystal.owner)
      const count = crystal.count
      evTick(target, count * count + (owner ? evMastery(owner) : 0), 'Explosión cristalina ×' + count)
      const rank = evRank(owner, 'evFragment')
      if (rank) {
        for (const enemy of context.state.enemies.filter(e =>
          e !== target && alive(e) && distance(e, target) <= 1)) {
          evTick(enemy, rank >= 2 ? count + Number(rank >= 3) : 1, 'Fragmentación')
        }
      }
    }
    if (!alive(target)) return
    for (const [key,label] of [["evPrison","Aprisionar"],["evBind","Ataduras"],["wither31","Marchitamiento resonante"]]) {
      for (const [id,effect] of Object.entries(target[key] || {})) {
        const charges=effect.resonance||0
        delete effect.resonance
        resonanceBurst({state:context.state,alive,distance,log,evTick},evMastery,target,evOwner(id),charges,label+" · Resonancia",key==='wither31'&&evRank(evOwner(id),'evWitherRes')>=3?2:0,1,target)
        if (key === "evBind" && --effect.turns <= 0) delete target[key][id]
      }
    }
    for (const [id, prison] of Object.entries(target.evPrison || {})) {
      evTick(target, prison.damage, 'Aprisionar')
      if (--prison.turns <= 0) delete target.evPrison[id]
      if (!alive(target)) return
    }
    for (const key of ['evMortify', 'evTear', 'wither31']) {
      for (const [id, effect] of Object.entries(target[key] || {})) {
        effect.hits = 0
        if (--effect.turns <= 0) delete target[key][id]
      }
    }
    delete target.evChill
  }

  function rendTick(target) {
    for (const [id, rend] of Object.entries(target.baRends || {})) {
      if (!alive(target)) break
      const owner = context.state.party.find(p => p.id === id)
      evTick(target, rend.n, 'Desgarrar')
      if (!alive(target)) battleReward(owner, target)
      if (--rend.turns === 0) delete target.baRends[id]
    }
  }

  function tick40(target) {
    const bleed = target.edgeBleed40
    if (!bleed || !alive(target)) return
    const owner = context.state.party.find(p => p.id === bleed.owner)
    evTick(target, bleed.n, 'Desgarro de Filo encantado')
    if (!alive(target) && owner) battleReward(owner, target)
    if (--bleed.turns <= 0) delete target.edgeBleed40
  }

  function burn44(target) {
    for (const [id, burn] of Object.entries(target.burn44 || {})) {
      if (!alive(target)) break
      const owner = context.state.party.find(p => p.id === id)
      evTick(target, burn.n, 'Combustión')
      if (!alive(target) && owner) battleReward(owner, target)
      if (--burn.left <= 0) delete target.burn44[id]
    }
  }

  function bleed61(hero, steps) {
    if (hero.bleed61 && alive(hero) && steps > 0) {
      log(hero.name + ' · Desgarro causa ' + damage(hero, steps) + ' de daño.')
    }
  }

  function tick63(hero) {
    if (hero.venom63) {
      damage(hero, hero.venom63.n)
      if (!--hero.venom63.left) delete hero.venom63
    }
    if (hero.parasite63 && alive(hero)) {
      damage(hero, 2)
      if (alive(hero) && !--hero.parasite63.left) delete hero.parasite63
    }
  }

  return {
    radEnd, conjurerBurnEnd, wildEndEffects, evEndEffects, rendTick,
    tick40, burn44, bleed61, tick63
  }
}

export function resolveWoundTick(context, t,n,label){
 if(!n||!context.alive(t))return;
 let old=context.echoRealTarget,ctx=context.normContext,att=context.echoAttacker,wp=context.wildPeriodic;
 try{context.echoRealTarget=t;
    context.normContext=null;
    context.echoAttacker=null;
    context.wildPeriodic=true;
    let v=context.damage(t,n);
    context.log(t.name+' · '+label+': '+v+' de daño.')}
 finally{context.echoRealTarget=old;context.normContext=ctx;context.echoAttacker=att;context.wildPeriodic=wp}
}
