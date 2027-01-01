import { breakArmor, clampBrokenArmorResources } from './armor-break.mjs';
import {criticalEquipmentStep,equipmentShield,focusImpact,weaponOnImpact} from './equipment-combat.mjs';
import {protectFromChallenged} from './barbarian-progression-effects.mjs';
// Resolucion del dano y acceso al estado vigente del combate.
import { damageProfile, resolveProtectedDamage } from "./damage-balance.mjs";
import { chargeEnemyStructures } from "./ether-innate-resonance.mjs";
export function createCombatDamage(
  context,
  {
    ARM,
    log,
    adapted,
    getStats,
    protect26,
    earthBearReduction,
    guard44,
    current,
    hasOffShield,
    offhandItem,
    evShieldAbsorb,
    shareDamage,
    reprisal,
    evPreserve,
    earthLastStand,
    releaseBrokenResonance=()=>{},
    alive,
    restore,
    lastFlower,
    enforceHerbalLinks,
    radiationDeath=()=>{},
    wildArmorInit,
    wildDeath,
    normMax,
    normRank,
    distDeath,
    evOwner,
    evRank,
    distance,
    evMap,
    acR,
    acRecover,
    echoRank,
    earnIra,
    reactiveIra,
    combatRank,
    secondWind,
    syncPartyAura,
    immune31,
    explode38,
    rank,
    normEnemy,
    channel40,
    normalThrow,
    near62,
    venom63,
    owner63,
    guard63,
    foes62,
    trait62,
    normEnemyDamage,
    attack57,
    enemyMove,
    recover61,
    damage
  }
) {
  let equipmentDrain=false;
  function damageBase(t, n, ignore = 0) {
    if (t.burrow) return 0
    const wasAlive=alive(t);
    const beforeHP=t.hp;
    const deferredRadianceDeath=t.cls==='aruspice'&&t.id.startsWith('p')&&t.talents?.some(k=>/^radLastWill[23]?$/.test(k));
    const reportDeath=()=>{if(wasAlive&&!alive(t)&&!deferredRadianceDeath)radiationDeath(t,beforeHP,context.source40||context.echoAttacker)};
    if (context.starTarget58 === t) {
      t.dodged = false
      t.hp--
      reportDeath()
      return 1
    }
    if (context.echoRealTarget === t) {
      let d = Math.min(t.hp, n)
      t.hp -= d
      reportDeath()
      return d
    }
    t.dodged = false
    if (n <= 0) return 0
    if (!equipmentDrain && (t.id.startsWith('p') || t.initiative53) && n > 0 && t.saves > 0) {
      t.saves--
      t.dodged = true
      log(t.name + ' esquiva el golpe · quedan ' + t.saves + ' salvamentos.')
      return 0
    }
    if (context.evImpact?.target === t && !context.evPeriodic && !context.wildPeriodic) context.evImpact.hit = true
    if (!equipmentDrain && !context.evPeriodic && !context.wildPeriodic && !context.evSuppressStructureCharge && context.state?.phase === "battle" && context.state.enemies?.includes(t)) {
      chargeEnemyStructures(t, evOwner, evRank)
    }
    if (t.suit37) {
      const suit = t.suit37,
        loss = Math.max(0, n - 3),
        taken = Math.min(loss, suit.hp)
      suit.hp -= taken
      log('Exotraje · absorbe ' + taken + ' de daño. Quedan ' + suit.hp + ' PS.')
      if (!suit.hp) {
        delete t.suit37
        log('Exotraje destruido.')
      }
      n = loss - taken
      if (!n) return 0
    }
    const player = t.id.startsWith('p');
    const profile = damageProfile(ignore);
    const armor = Math.max(0, (t.armor || 0) + (t.armorDur > 0 ? t.evArmor?.prot || 0 : 0) +
      (t.protection53 || 0) - (profile.armorIgnore || 0));
    const reduction = player ? getStats(t).reduction + protect26(t)
      : earthBearReduction(t) + (t.resist57 || 0);
    const caster = context.source40 || context.action24?.p;
    const skillImpact = caster?.id?.startsWith('p') && caster === context.action24?.p &&
      context.action24.skill && t.id.startsWith('e') && !context.evPeriodic &&
      !context.wildPeriodic && !context.turretActive58;
    const penetration = profile.penetration ?? (skillImpact ? getStats(caster).penetration : 0);
    let v = resolveProtectedDamage(n, armor + reduction, penetration, profile.direct);
    const ward=player?equipmentShield(t,context.state.round,v>0?v:n,!!context.baChallengeAttacker&&!context.evPeriodic&&!context.wildPeriodic):null;
    if(ward)v=Math.max(0,v-((v>0?v:n)-ward.damage));
    const oldRefuerzo=t.evArmor
    if (player && t.armorDur > 0 && !context.evPeriodic && !guard44(t) && !ward?.protectArmor) {
      if (t.evArmor?.dur > 0) t.evArmor.dur--
      else t.armorDur--
      if (t.armorDur === 0) {
        breakArmor(t, ARM)
        delete t.evArmor
        log(t.name + ' · armadura rota.')
      }
    }
    if (
      (player || t.stats52) &&
      v > 0 &&
      hasOffShield(t) &&
      t.shieldRound !== context.state.round
    ) {
      t.shieldRound = context.state.round
      let blocked = Math.min(v, offhandItem(t).block || 1)
      v -= blocked
      log(t.name + ' bloquea ' + blocked + ' daño con su escudo.')
    }
    if (t.earthFort) {
      let s = Math.min(t.earthFort, v)
      t.earthFort -= s
      v -= s
    }
    if (t.shield) {
      let s = Math.min(t.shield, v)
      t.shield -= s
      v -= s
    }
    const evBlock = evShieldAbsorb(t, v)
    v = evBlock.v;
    if (!context.evPeriodic && !context.wildPeriodic) v = protectFromChallenged(t, context.baChallengeAttacker, v);
    v = shareDamage(t, reprisal(t, v))
    t.hp = Math.max(0, t.hp - v)
    if (player) clampBrokenArmorResources(t,getStats,ARM)
    if (player) evPreserve(t)
    earthLastStand(t)
    if (context.evImpact?.target !== t) releaseBrokenResonance(t, evBlock.broken, oldRefuerzo && !t.evArmor ? oldRefuerzo : null)
    if (v > 0 && t.seed && t.id.startsWith('p') && alive(t)) {
      const seed = t.seed
      t.seed = null
      const h = restore(t, seed.heal)
      log(t.name + ' · Semilla vital: +' + h + ' PS.')
    }
    reportDeath()
    if (t.herbal && !alive(t)) lastFlower(t)
    if (t.id.startsWith('p') && !alive(t)&&!deferredRadianceDeath) enforceHerbalLinks()
    return v
  }

  function damageWild(t, n, ignore = 0) {
    let was = alive(t)
    wildArmorInit(t)
    let had =
      was && t.id.startsWith('e') && t.armor > 0 && t.armorDur > 0 && n > 0 && !context.wildPeriodic && !equipmentDrain
    let v = damageBase(t, n, ignore)
    if (had && !t.dodged && !t.burrow) {
      t.armorDur = Math.max(0, t.armorDur - 1)
      if (!t.armorDur) {
        t.armor = 0
        log(t.name + ' · armadura rota.')
      }
    }
    if (was && !alive(t)) wildDeath(t)
    return v
  }

  function damageNormalization(t, n, ignore = 0) {
    if (context.normContext && context.normContext !== t) {
      n = Math.max(0, n - normMax(context.normContext, 'normWeak') - normRank(t, 'normResist'))
    }
    return damageWild(t, n, ignore)
  }

  function damageDistortion(t, n, ignore = 0) {
    let was = alive(t)
    let v = damageNormalization(t, n, ignore)
    if (was && !alive(t)) distDeath(t)
    return v
  }

  function damageEvocation(t, n, ignore = 0) {
    let was = alive(t),
      marks = t.evRes ? { ...t.evRes } : null
    let v = damageDistortion(t, n, ignore)
    if (was && !alive(t) && marks) {
      delete t.evRes
      for (const [id, q] of Object.entries(marks)) {
        let p = evOwner(id),
          r = evRank(p, 'evReverb')
        if (!r) continue
        let list = context.state.enemies.filter((e) => e !== t && alive(e) && distance(t, e) <= (r >= 3 ? 2 : 1))
        for (const e of r === 1 ? list.slice(0, 1) : list) {
          let a = evMap(e, 'evRes')
          a[id] = { damage: q.damage, count: Math.max(1, a[id]?.count || 0) }
        }
      }
    }
    return v
  }

  function damageArcane(t, n, ignore = 0) {
    let was = alive(t),
      v = damageEvocation(t, n, ignore)
    if (v > 0 && t.acSheep) delete t.acSheep
    if (was && !alive(t) && t.acEmbedded) {
      for (const id of Object.keys(t.acEmbedded)) {
        let p = context.state.party.find((a) => a.id === id)
        if (p && acR(p, 'acPost')) acRecover(p, t)
      }
    }
    return v
  }

  function damageEcho(t, n, ignore = 0) {
    let a = context.echoAttacker
    if (!a || !t.id.startsWith('e') || n <= 0) return damageArcane(t, n, ignore)
    let extra = 0
    for (let m of context.state.party) {
      if (!m.copyAlly || !alive(m)) continue
      let partner = m === a ? m.copyAlly : m.copyAlly === a.id ? m.id : null
      if (partner && t.ecoHits?.[partner] === context.state.round)
        extra = Math.max(extra, 2 * echoRank(m, 'ecoPair'))
    }
    let v = damageArcane(
      t,
      n + extra + (context.echoMagic && a === current() ? 2 * echoRank(a, 'power') : 0),
      ignore
    )
    if (v > 0) {
      ;(t.ecoHits ??= {})[a.id] = context.state.round
      if (extra) log(a.name + ' · Unísono +' + extra + '.')
    }
    return v
  }

  function damageBarbarian(t, ...args) {
    let v = damageEcho(t, ...args)
    if (v > 0) {
      reactiveIra(t)
      secondWind(t)
    }
    if (!alive(t) && context.state?.party?.includes(t)) {
      for (const e of context.state.enemies) if (e.baChallenge?.id === t.id) delete e.baChallenge
      if (t.cls === 'barbaro') syncPartyAura()
    }
    return v
  }

  function damageImmunity(t, n, ignore = 0) {
    if (immune31(t)) {
      t.dodged = false
      return 0
    }
    return damageBarbarian(t, n, ignore)
  }

  function damageTurret(t, ...args) {
    const live = alive(t),
      v = damageImmunity(t, ...args)
    if (
      live &&
      !alive(t) &&
      t.turret32 &&
      echoRank(
        context.state.party.find((a) => a.id === t.owner),
        'enDestruct'
      ) >= 2
    )
      explode38(t)
    if (t.strip38 && (!t.armor || !alive(t))) delete t.strip38
    return v
  }

  function damageMissileReserve(p, ...args) {
    const before = p.hp,
      v = damageTurret(p, ...args)
    if (
      p.cls === 'encantador' &&
      alive(p) &&
      p.hp < before &&
      rank(p, 'enMissile') &&
      echoRank(p, 'enReserve')
    ) {
      const max = getStats(p).hp
      const earned = p.hp * 4 <= max && echoRank(p, 'enReserve') >= 2 ? 2 : p.hp * 2 <= max ? 1 : 0
      if (earned > (p.reserve39 || 0)) {
        log(
          'Reserva de emergencia · +' +
            (earned - (p.reserve39 || 0)) +
            ' de munición para ' +
            p.name
        )
        p.reserve39 = earned
      }
    }
    return v
  }

  function damageWeaponChannel(t, n, ...args) {
    const owner =
      equipmentDrain || context.turretActive58 || context.starTarget58 === t
        ? null
        : context.source40 || context.action24?.p
    if (owner && normEnemy(t) && n > 0) {
      if (owner.weapon32) {
        n += owner.weapon32.master47 || 0
        if (owner.weapon32.imbue && !owner.pierce44) {
          owner.pierce44 = true
          const profile = damageProfile(args[0]);
          profile.armorIgnore = (profile.armorIgnore || 0) + owner.weapon32.imbue;
          args[0] = profile
        }
      }
      n = Math.max(0, n - channel40(owner))
    }
    return damageMissileReserve(t, n, ...args)
  }

  function damageEnemyProtection(t, n, ...args) {
    const hero = context.source40 || context.action24?.p,
      k = context.action24?.k
    const direct =
      hero &&
      hero === context.action24?.p &&
      t.id.startsWith('e') &&
      n > 0 &&
      !context.turretActive58 &&
      !context.starTarget58 &&
      (k === 'hit' || normalThrow(k) || context.action24.skill)
    if (direct && hero.calm61) n = Math.max(0, n - 1)
    if (direct && (k === 'hit' || normalThrow(k))) {
      if (hero.fury61) {
        delete hero.fury61
        const a = context.state.party
          .filter((a) => alive(a) && a !== hero && !a.burrow)
          .sort((a, b) => distance(hero, a) - distance(hero, b))[0]
        if (a) {
          log('Furia desvía el ataque de ' + hero.name + ' hacia ' + a.name + '.')
          damageWeaponChannel(a, n, ...args)
          return 0
        }
      }
      const bear = context.state.enemies.find(
        (a) =>
          alive(a) &&
          a !== t &&
          ['bear', 'wolf'].includes(a.rad61?.form) &&
          distance(a, t) <= 1 &&
          distance(hero, a) <= distance(hero, t) &&
          !a.rad61.guard
      )
      if (bear) {
        bear.rad61.guard = true
        log(bear.name + ' protege a ' + t.name + '.')
        damage61Guard(bear, n, args)
        return 0
      }
    }
    return t.id?.startsWith('e') && context.state?.enemies
      ? protect62(t, n, args, direct ? hero : null)
      : damage61Guard(t, n, args, null)
  }

  function damage61Guard(t, n, args, hero) {
    if (!context.starTarget58 && n > 0 && ['bear', 'wolf'].includes(t.rad61?.form))
      n = Math.max(0, n - (t.rad61.form === 'wolf' ? 4 : 2))
    const actor=context.source40||context.action24?.p, action=context.action24;
    const round=context.state?.round;
    const eligible=!!actor&&actor===action?.p&&actor.id?.startsWith('p')&&t.id?.startsWith('e')&&
      alive(t)&&n>0&&!t.burrow&&!equipmentDrain&&!context.evPeriodic&&!context.wildPeriodic&&
      !context.turretActive58&&!context.starTarget58&&!context.baChallengeAttacker&&
      (action.k==='hit'||normalThrow(action.k)||action.skill);
    const hadArmor=eligible&&t.armorDur>0&&t.armor>0;
    const impact=eligible?focusImpact(actor,round,n,args[0],action.skill):null;
    let v=damageWeaponChannel(t,impact?.total??n,...(impact?[impact.profile,...args.slice(1)]:args));
    if(eligible&&!t.dodged){
      if(impact.extra)actor.equipmentFocusRound=round;
      weaponOnImpact(actor,t,round,{log,restore,hadArmor,drain:(target,amount)=>{
        equipmentDrain=true;
        try{
          const hp=target.hp;
          damageWeaponChannel(target,amount,{direct:amount});
          v+=Math.max(0,hp-target.hp);
        }finally{equipmentDrain=false;}
      }});
    }
    if (v > 0 && alive(t) && t.seed61) {
      const heal = t.seed61
      delete t.seed61
      recover61(t, heal)
    }
    if (v > 0 && hero && alive(hero) && t.spines61 && distance(hero, t) === 1)
      log('Espinas devuelve ' + damageWeaponChannel(hero, 1) + ' de daño a ' + hero.name + '.')
    return v
  }

  function protect62(t, n, args, hero) {
    if (!alive(t) || !n || context.starTarget58 || context.echoRealTarget === t)
      return damage61Guard(t, n, args, hero)
    if (hero && t.pet57 === 'hostigador' && near62(hero, t, 1)) venom63(hero, owner63(t))
    n = Math.max(0, n - guard63(t) - (t.rock63 ? 2 : 0))
    if (t.safe62 || t.sleep62) {
      t.dodged = true
      return 0
    }
    if (hero) {
      const guard = foes62().find((a) => a.protect62 === t.id && a !== t)
      if (guard) {
        delete guard.protect62
        log(guard.name + ' interviene.')
        return protect62(guard, Math.max(0, n - trait62(guard, 'Guardaespaldas')), args, null)
      }
      if (t.ready62) {
        delete t.ready62
        if (near62(t, hero, 1) || t.ammo52) normEnemyDamage(t, hero, attack57(t), false)
        return 0
      }
      if (hero.res62) {
        const v = hero.res62
        delete hero.res62
        damage(hero, v)
      }
      if (hero.tear62 || hero.mort62) damage(hero, 1)
      if (hero.wither62) hero.numb62 = (hero.numb62 || 0) + 1
    }
    if (t.shield62) {
      n = Math.max(0, n - 1)
      t.shield62--
    }
    if (foes62().some((a) => a.haven62 && near62(a.haven62, t, 2))) n = Math.max(0, n - 1)
    if (foes62().some((a) => a.aura62 && near62(a, t, enemyMove(a)))) n = Math.max(0, n - 1)
    const v = damage61Guard(t, n, args, hero)
    if (v && trait62(t, 'Ira')) {
      t.ai62.rage++
      if (t.ai62.rank === 3) t.progress44 = (t.progress44 + 1) % t.critEvery44
    }
    return v
  }

  return { damageEnemyProtection }
}

export function resolvePlayerHit(context, p,t,base,ignore=0,magic=true,ability=magic,recordHit=null) {
  const {
    contactBasic, contactSkill, spectralStrike, rawFlesh, sacrificeBonus, FIXED_WEAPON_SKILLS, skillPower,
    getStats, claim38, basicSteps, cover44, skill58, echoMagic, hasTalent,
    echoRank, rank, isShot33, prime45, weaponFamily, waterBonus, painfulBonus,
    talRank, distance, log, battlePresence, takeCry, distDamageCut, boost44,
    battleHit, meleeEffects, combatRank, criticalPain, fireCritical, addClaw, addGreatClaw
  } = context;
if((p.casting==='hit'?contactBasic(p):contactSkill(p.casting))||(!magic&&!ability&&p.copyEnemy?.range===1))base+=spectralStrike(p,t,p.casting);
 if(p.cls==='aruspice'){
 const close=p.casting==='hit'?contactBasic(p):contactSkill(p.casting);
 base+=rawFlesh(p)+(close?sacrificeBonus(p):0);
 if(close&&p.casting==='hit'&&t.bindingVines?.[p.id])base+=2
}
    if(ability&&FIXED_WEAPON_SKILLS.has(p.casting))base+=skillPower(p,p.casting);
    else if(ability&&['gold','viridian','enHarpoon','pulse','enIntense','enCharged','laser','strike','charge','bomb','rage','echoWave'].includes(p.casting))base+=skillPower(p,p.casting);
    let st=getStats(p),sab38=claim38(p,t),step=sab38||p.casting==='sniper'?0:basicSteps(p);
    if(step)step*=cover44(p,t);
    if(p.casting==='glacialbolt')step*=2;
    // Sumada al propio golpe, la aceleración no puede saltarse el umbral de un crítico ya listo.
    if(step&&p.daggerHaste){step+=p.daggerHaste;delete p.daggerHaste}
    step=criticalEquipmentStep(p,context.state?.round,step);
    p.attacks+=step;
    let n=Math.max(1,Math.floor(base+(ability?skill58(p,p.casting)+(magic&&!echoMagic&&hasTalent(p,'power')?2*echoRank(p,'power'):0):0)+(p.boost||0)+(ability?(p.castBonus||0):0)+(ability&&p.cls!=='aruspice'?Math.max(0,rank(p,p.casting)-1):0)+(magic?0:(p.physBoost||0))+(hasTalent(p,'signature')&&p.cls==='barbaro'&&p.baFrenzyState?2:0)));
    p.boost=0;
    if(!magic)p.physBoost=0;
    let crit=sab38||!!p.forcePulse33||p.casting==='sniper'||p.attacks%st.critEvery<step;
    if(!crit&&p.baIraCrit>0){crit=true;
    p.baIraCrit--}
    if(p.digCritReady&&(p.casting==='hit'?contactBasic(p):contactSkill(p.casting))){crit=true;
    delete p.digCritReady}
    if(p.disarmed26)crit=false;
    if(isShot33(p.casting))p.pulseCrit33=crit;
    if(crit&&(p.casting==='hit'?contactBasic(p):contactSkill(p.casting)))prime45(p);
    if(crit)n+=st.crit;
    const weaponBasic=!magic&&p.casting==='hit'&&!p.tiger&&!p.bear&&!p.wolf;
    if(weaponBasic&&weaponFamily(p.weapon)===5&&crit)n+=2;
    if(weaponBasic&&weaponFamily(p.weapon)===6)ignore=Math.max(ignore,1);
    if(weaponBasic&&weaponFamily(p.weapon)===9&&!p.talTurn?.industrialBlade){(p.talTurn??={}).industrialBlade=true;
    n++}
    const wb=waterBonus(p,t,crit);
    n+=wb.bonus;
    ignore=Math.max(ignore,wb.ignore);
    n+=painfulBonus(p,t);
    if(!magic&&p.tiger&&p.casting==='hit'&&talRank(p,'wildAruspice')&&!p.talTurn.wild){p.talTurn.wild=true;
    n+=talRank(p,'wildAruspice')}
    let animal=!magic&&(p.tiger||p.bear)&&['hit','scratch'].includes(p.casting)&&distance(p,t)===1;
    if(animal&&talRank(p,'jugular')&&t.hp<=p.level+2*talRank(p,'jugular')){n+=p.level+2;
    log(p.name+' · A la yugular: +'+(p.level+2)+' daño.');
    }
    if(p.cls==='barbaro'&&ability&&['baFury','baShock','baClamor','shout','stampede'].includes(p.casting)&&combatRank(p,'baVoice')>=3)n++;
    let raw=Math.max(0,n+battlePresence(p)+takeCry(p)-distDamageCut(p));
 if(p.casting==='hit'&&contactBasic(p)&&p.super32){
  raw=Math.floor(raw*p.super32/100)+boost44(p);delete p.super32;const inhibit=echoRank(p,'enInhibit');if(inhibit)t.inhibit44=inhibit;
 }
    if(p.extraBoost33)raw=Math.floor(raw*1.5);
    if(recordHit)recordHit(raw);
    const indirectChallengeSkills=new Set(['baFury','shout','bladeStorm','stampede','shockWave']);
    const isDirectHit=p.cls==='barbaro'&&context.action24?.p===p&&!indirectChallengeSkills.has(p.casting)&&!context.turretActive58&&!context.starTarget58;
    const penetration = ability ? st.penetration : 0;
    const direct = ability && p.casting==='baExecute' && combatRank(p,'baExecutioner')>=3 ? 2 : 0;
    const defense = penetration || direct ? {armorIgnore: ignore, penetration, direct} : ignore;
    let v=battleHit(p,t,raw+direct,defense,isDirectHit);
    meleeEffects(p,t,crit,v);
    let sacred=magic&&['spiral','expiation','penance'].includes(p.casting);
    log(`${p.name} inflige ${v}${sacred?' de daño sagrado':''} a ${t.name}${crit?' (crítico)':''}.`);
    if(crit&&v>0){if(combatRank(p,'baAim')&&!p.talTurn?.aimUsed)p.baAim=true;
    criticalPain(p,t);
    fireCritical(p,t);
    }
    if(v>0&&animal){addClaw(p,t);
    if(crit)addGreatClaw(p,t);
    }
    return v}
