// Adaptadores de las acciones comunes históricas: delegan en las capas
// anteriores y consultan las dependencias vigentes de la sesión.
export function createCommonActionLayers(context) {
  function itemValidation(delegate) {
    return function(p,k,x,y) {
      if (k==='gel' && !context.state.items.gel) return false;
      if (k==='mirror') {
        const t = (0,context.at)(x,y);
        if (!t || t===p || t.cls==='mistico') return false;
      }
      return delegate(p,k,x,y);
    };
  }

  function personalUse(delegate) {
    return function(p,k) {
      const {alive,freeEchoRest,itemAllowed} = context;
      if (k==='rest') return alive(p) && !p.windPending && (p.actions>0 || freeEchoRest(p));
      if (k==='throwKnife') return itemAllowed(p,'knife',false) || itemAllowed(p,'conjknives',true);
      if (k==='throwConj') return itemAllowed(p,'conjknives',true);
      if (k==='gel') return itemAllowed(p,'gel',false);
      return delegate(p,k);
    };
  }

  function personalValidation(delegate) {
    return function(p,k,x,y) {
      const {at,itemAllowed,distance,skillDef,canUseSkill} = context;
      if (['throwKnife','throwConj','gel'].includes(k)) {
        const t = at(x,y);
        return itemAllowed(p,k==='throwKnife'?'knife':k==='throwConj'?'conjknives':'gel',k==='throwConj') &&
          !!t && t.id.startsWith('e') && distance(p,t)<=skillDef(p,k)[2];
      }
      if (k==='rest') return context.state.phase==='battle' && canUseSkill(p,k) && at(x,y)===p;
      return delegate(p,k,x,y);
    };
  }

  function personalAction(delegate) {
    return function(x,y) {
      const p = (0,context.current)();
      const k = context.selected;
      if (k==='rest') {
        if ((0,context.valid)(p,k,x,y)) (0,context.restAction)();
        return;
      }
      if (!['throwKnife','throwConj','gel'].includes(k)) return delegate(x,y);
      if (!(0,context.valid)(p,k,x,y)) return;
      const t = (0,context.at)(x,y);
      const n = k==='throwConj' ? p.conjured.conjknives.shift() : k==='gel' ? 3 : 2;
      if (k!=='throwConj') p.inventory[k==='gel'?'gel':'knife']--;
      p.actions--;
      const d = (0,context.damage)(t,n,k==='gel'?999:0);
      if (k==='gel' && (0,context.alive)(t)) t.root=2;
      (0,context.log)(p.name+' lanza '+(k==='gel'?'gel congelante':'un cuchillo')+': '+d+' daño a '+t.name+'.');
      context.selected='move';
      (0,context.check)();
      (0,context.save)();
      (0,context.render)();
    };
  }

  function repairUse(delegate) {
    return (p,k) => k==='repair' ? (0,context.repairAllowed)(p) : delegate(p,k);
  }

  function repairValidation(delegate) {
    return (p,k,x,y) => k==='repair' ? (0,context.repairAllowed)(p) && (0,context.at)(x,y)===p : delegate(p,k,x,y);
  }

  function repairAction(delegate) {
    return function(x,y) {
      if (context.selected==='repair') {
        if ((0,context.valid)((0,context.current)(),'repair',x,y)) (0,context.repairAction)();
        return;
      }
      return delegate(x,y);
    };
  }

  function ammoUse(delegate) {
    return function(p,k) {
      if (k==='collectStones') return (0,context.personalUsable)(p) && (p.actions>0 || !!(0,context.physicalFor)(p,k));
      if (k==='throwKnife') return (0,context.canThrow)(p,k) || (0,context.canThrow)(p,'throwConj');
      if (k==='throwConj' || Object.hasOwn(context.THROW_SKILLS,k)) return (0,context.canThrow)(p,k);
      return delegate(p,k);
    };
  }

  function ammoValidation(delegate) {
    return function(p,k,x,y) {
      if (k==='collectStones') return (0,context.canUseSkill)(p,k) && (0,context.at)(x,y)===p;
      if (k==='throwConj' || Object.hasOwn(context.THROW_SKILLS,k)) {
        const t = (0,context.at)(x,y);
        return (0,context.canThrow)(p,k) && !!t && (0,context.alive)(t) && t.id.startsWith('e') &&
          (0,context.distance)(p,t)<=(0,context.ammoRange)(p,k);
      }
      return delegate(p,k,x,y);
    };
  }

  function ammoAction(delegate) {
    return function(x,y) {
      const p = (0,context.current)();
      const k = context.selected;
      if (k==='collectStones') {
        if ((0,context.valid)(p,k,x,y)) (0,context.collectStones)();
        return;
      }
      if (k!=='throwConj' && !Object.hasOwn(context.THROW_SKILLS,k)) return delegate(x,y);
      if (!(0,context.valid)(p,k,x,y)) return;
      const t = (0,context.at)(x,y);
      const n = Math.max(0,(0,context.ammoDamage)(p,k)+(0,context.takeCry)(p)-(0,context.distDamageCut)(p));
      const item = context.THROW_SKILLS[k];
      if (k==='throwConj') p.conjured.conjknives.shift();
      else p.inventory[item]--;
      (0,context.evPay)(p,k);
      (0,context.powerProgress)(p,k);
      const d = (0,context.strike38)(p,t,n+(0,context.ecoRecover)(p)+(0,context.rawFlesh)(p));
      (0,context.log)(p.name+' · '+(k==='throwConj'?'Cuchillo conjurado':context.THROW_ITEMS[item].name)+': '+d+' daño a '+t.name+'.');
      context.selected='move';
      (0,context.check)();
      (0,context.save)();
      (0,context.render)();
    };
  }

  return {itemValidation,personalUse,personalValidation,personalAction,repairUse,repairValidation,repairAction,
    ammoUse,ammoValidation,ammoAction};
}
