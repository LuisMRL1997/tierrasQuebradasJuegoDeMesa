import * as effects from './relic-effects.mjs';
import * as relics from './relics.mjs';
import {chooseRandom} from './rewards.mjs';
import {resolveRelicAction} from './combat-action-resolution.mjs';
import {validateRelicAction} from './combat-targeting.mjs';
import {spendRelicAction} from './combat-action-cost.mjs';

// Coordina la atribución y emisión de eventos; las reglas de cada reliquia
// siguen en relic-effects.mjs. El contexto pertenece a una sola sesión.
export function createRelicCombat(context, {
  damageEnemyProtection, hasRelic, equippedRelicDefs, onImpact = () => {}, onRadianceDeath=()=>{}, random = () => Math.random()
}) {
  const relicEvents = effects.createRelicEventHandlers({
    rawDamage: rawRelicDamage,
    restore: (...args) => (0,context.restore)(...args),
    getStats: p => (0,context.getStats)(p),
    log: (...args) => (0,context.log)(...args),
    grantPhysical: (...args) => (0,context.grantPhysical)(...args),
    chooseRandom: items => chooseRandom(items, random),
    alive: (...args) => (0,context.alive)(...args),
    distance: (...args) => (0,context.distance)(...args)
  });

  let relicResolving = false;
  let relicAttacker = null;
  let relicAttackContext = null;

  function rawRelicDamage(target,n) {
    const was = relicResolving;
    relicResolving = true;
    try {
      const before = target?.hp || 0;
      damage(target,n);
      return Math.max(0,before-(target?.hp||0));
    } finally {
      relicResolving = was;
    }
  }

  function emitRelicEvent(event,payload) {
    relicEvents.emit(context.state,event,payload,relicResolving);
  }

  function damage(t,n,ignore=0) {
    if (t?.id?.startsWith('p')) {
      t.relicBattle ??= {};
      t.relicTurn ??= {};
    }
    if (!relicResolving && t?.id?.startsWith('e') && relicAttackContext?.p) {
      prepareRelicAttack(relicAttackContext.p,relicAttackContext.attackKey,t);
    }
    const before = t?.hp || 0;
    const max = t?.id?.startsWith('p') ? (0,context.getStats)(t).hp : 0;
    const attacker = relicAttacker;
    const dealt = damageEnemyProtection(t,n,ignore);
    onImpact(context.state,t,before,attacker||relicAttackContext?.p);
    const finalizeRadianceDeath=()=>{
      if(before>0&&t.hp<=0&&t.cls==='aruspice'&&t.id.startsWith('p')&&t.talents?.some(k=>/^radLastWill[23]?$/.test(k)))onRadianceDeath(t,before);
    };
    if (relicResolving){finalizeRadianceDeath();return dealt}

    const lost = Math.max(0,before-(t.hp||0));
    if (t?.id?.startsWith('e') && relicAttackContext?.p) {
      const attack = relicAttackContext;
      if (lost>0) {
        emitRelicEvent('attack',{p:attack.p,target:t,amount:lost,attackKey:attack.attackKey,melee:attack.melee});
        emitRelicEvent('damage_dealt',{p:attack.p,target:t,amount:lost,attackKey:attack.attackKey,melee:attack.melee});
        if (before>0 && (t.hp||0)<=0) {
          emitRelicEvent('enemy_defeated',{p:attack.p,target:t});
        }
      }
      return dealt;
    }
    if (!t?.id?.startsWith('p')) return dealt;

    if (lost>0) {
      if ((t.hp||0)<=0) emitRelicEvent('lethal',{p:t,before,max,amount:lost});
      emitRelicEvent('damage_received',{p:t,attacker,before,after:t.hp,max,amount:lost});
      finalizeRadianceDeath();
    }
    return dealt;
  }

  function prepareRelicAttack(p,key,t) {
    if (!p?.id?.startsWith('p') || !t?.id?.startsWith('e') || !(0,context.alive)(t) || !hasRelic(p,'destinyFeather')) return;
    effects.claimDestinyFeatherFirstAttack(p);
  }

  function strikeLayer(delegate) {
    return function(p,t,...args) {
      if (relicAttackContext?.p===p) prepareRelicAttack(p,relicAttackContext.attackKey,t);
      return delegate(p,t,...args);
    };
  }

  function hurtLayer(delegate) {
    return function(p,t,...args) {
      const attackKey = p.casting;
      const melee = attackKey==='hit' ? (0,context.contactBasic)(p) : (0,context.contactSkill)(attackKey);
      prepareRelicAttack(p,attackKey,t);
      const st = (0,context.getStats)(p);
      let step = attackKey==='sniper' ? 0 : attackKey==='headhunter' ? 2 : 1;
      // El avance de la daga se suma al golpe y puede volverlo crítico.
      if (step) step += p.daggerHaste ?? 0;
      const naturalCrit = attackKey==='sniper' || p.digCritReady || p.forcePulse33 || p.baIraCrit>0 ||
        !!t?.marks38?.[p.id] || (step>0 && (p.attacks+step)%st.critEvery<step);
      const forceEye = effects.shouldForceSilentEyeCritical(p,naturalCrit,hasRelic(p,'silentEye'));
      const priorForce = p.forcePulse33;
      if (forceEye) {
        p.forcePulse33 = true;
        effects.markSilentEyeUsed(p);
      }
      const previous = relicAttackContext;
      relicAttackContext ??= {p,attackKey,melee};
      try {
        const amount = delegate(p,t,...args);
        const critical = naturalCrit || forceEye;
        if (critical) emitRelicEvent('critical',{p,target:t,critical});
        return amount;
      } finally {
        relicAttackContext = previous;
        if (forceEye) p.forcePulse33 = priorForce;
      }
    };
  }

  function arcHitLayer(delegate) {
    return function(p,t,base,options={}) {
      const attackKey = p.casting;
      const melee = !!options.melee;
      prepareRelicAttack(p,attackKey,t);
      const st = (0,context.getStats)(p);
      const step = 1;
      const naturalCrit = !!options.forced || (step>0 && (p.attacks+step)%st.critEvery<step) || !!p.acFirstCrit;
      const forceEye = effects.shouldForceSilentEyeCritical(p,naturalCrit,hasRelic(p,'silentEye'));
      const priorAttacks = p.attacks;
      const priorCrit = p.acFirstCrit;
      if (forceEye) {
        p.acFirstCrit = true;
        effects.markSilentEyeUsed(p);
      }
      const previous = relicAttackContext;
      relicAttackContext ??= {p,attackKey,melee};
      try {
        const amount = delegate(p,t,base,options);
        if (forceEye) p.attacks = priorAttacks+step;
        const critical = naturalCrit || forceEye;
        if (critical) emitRelicEvent('critical',{p,target:t,critical});
        return amount;
      } finally {
        relicAttackContext = previous;
        if (forceEye) p.acFirstCrit = priorCrit;
      }
    };
  }

  function restLayer(delegate) {
    return function(...args) {
      const p = (0,context.current)();
      const before = p?.fv || 0;
      const actions = p?.actions || 0;
      const result = delegate(...args);
      if (p && (p.fv!==before || p.actions!==actions)) emitRelicEvent('rest',{p,amount:p.fv-before});
      return result;
    };
  }

  function withAttacker(attacker, action) {
    const previous = relicAttacker;
    relicAttacker = attacker;
    try {
      return action();
    } finally {
      relicAttacker = previous;
    }
  }

  function enemyDamageLayer(delegate) {
    return (e,t,n,magic) => withAttacker(e, () => delegate(e,t,n,magic));
  }

  function furyLayer(delegate) {
    return (e,...args) => withAttacker(e, () => delegate(e,...args));
  }

  function abilityRangeLayer(delegate) {
    return function(p,k,n=(0,context.rank)(p,k)||1) {
      const range = delegate(p,k,n);
      const bonus = relics.relicAbilityRangeBonus(equippedRelicDefs(p));
      return range>0 && !(0,context.contactSkill)(k) && k!=='move' ? range+bonus : range;
    };
  }

  function ammoRangeLayer(delegate) {
    return (p,k) => delegate(p,k) + relics.relicThrowRangeBonus(equippedRelicDefs(p));
  }

  function startingAmmoLayer(delegate) {
    return (p,k) => delegate(p,k) + relics.relicStartingAmmoBonus(equippedRelicDefs(p),k);
  }

  function canUseBeggarCore(p) {
    return effects.canUseRelicDrain(p, context.state);
  }

  function availableSkillsLayer(delegate) {
    return function(p) {
      const available = delegate(p);
      if (canUseBeggarCore(p)) available.push('relicDrain');
      return available;
    };
  }

  function canUseSkillLayer(delegate) {
    return (p,k) => k==='relicDrain' ? canUseBeggarCore(p) : delegate(p,k);
  }

  function validLayer(delegate) {
    return (p,k,x,y) => validateRelicAction({
      canUseBeggarCore,
      get state() { return context.state; },
      alive: context.alive,
      distance: context.distance,
      effectSystem: effects
    }, delegate,p,k,x,y);
  }

  function spendLayer(delegate) {
    return (p,k,...args) => spendRelicAction({effectSystem: effects},delegate,p,k,...args);
  }

  function advancedLayer(delegate) {
    return function(p,k,t,x,y,st) {
      if (k==='relicDrain') {
        relicEvents.drain(context.state,p);
        return;
      }
      return delegate(p,k,t,x,y,st);
    };
  }

  function actionLayer(delegate) {
    return (x,y,...args) => resolveRelicAction({
      current: context.current,
      get selected() { return context.selected; },
      get relicAttackContext() { return relicAttackContext; },
      set relicAttackContext(value) { relicAttackContext=value; },
      valid: context.valid,
      contactBasic: context.contactBasic,
      contactSkill: context.contactSkill
    },delegate,x,y,...args);
  }

  return {
    damage, emitRelicEvent, canUseBeggarCore,
    get attacker() { return relicAttacker; },
    set attacker(value) { relicAttacker=value; },
    enemyDamageLayer, furyLayer, strikeLayer, hurtLayer, arcHitLayer, restLayer,
    abilityRangeLayer, ammoRangeLayer, startingAmmoLayer,
    availableSkillsLayer, canUseSkillLayer, validLayer, spendLayer, advancedLayer, actionLayer
  };
}
