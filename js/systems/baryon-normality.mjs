import {useCount} from './barbarian-progression-effects.mjs';
// Reglas de Barión: Normalidad y supresión.
export function createBaryonNormality(context) {
  function normRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'normality')?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  function normOwner(id){
    return context.state.party.find(p=>p.id===id)
  }
  function normSummon(t){
    return !!(t&&(t.demon||t.summoned||t.magicalSummon||t.herbal||t.hydraHead||t.spider||t.element))
  }
  function normEnemy(t){
    return !!t?.id?.startsWith('e')
  }
  function normShield(t){
    return (t.shield||0)>0||(t.magicBarrier||0)>0;
  }
  function normHealCut(p){
    return normRank(p,'normNeutral')===2?3:2
  }
  function normFV(t){
    return Math.max(0,t.fv||0)
  }
  function normInitEnemy(e,stage){
    e.maxFV??=stage>0?2:0;
    e.fv??=e.maxFV;
  }
  function normDrain(p,t){
    if(!normRank(p,'normErosion'))return;
    p.talTurn??={};
    if(p.talTurn.protorayDrain||!normFV(t))return;
    p.talTurn.protorayDrain=true;
    t.fv--;
    (0,context.spent57)(t);
    (0,context.log)(t.name+' pierde 1 FV por Protorayo.');
  }
  function normCharges(p,k){
    return (p.normUsed?.[k]||0)
  }
  function normLimit(p,k){
    return 1+normRank(p,k==='banish'?'normExorcism':'normRupture')
  }
  function normFree(p,k){
    return k==='purge'&&normCharges(p,k)<normRank(p,'normDispel')
  }
  function normMagic(p,k){
    return ['link','waterArmLash','headLash','windcopy'].includes(k)||((context.S[k]?.[3]||0)>0&&!['charge','rage','jet','turret','pulse','overload'].includes(k))
  }
  function normBlocked(p,k){
    return normMagic(p,k)&&(0,context.normMax)(p,'normNull')>0;
  }
  function normTrigger(t,deficit=0){
    for(const [id,m] of Object.entries(t.normMark||{})){
      delete t.normMark[id];
      if(!(0,context.alive)(t))break;
      let p=normOwner(id);
      let old=context.normContext;
      context.normContext=null;
      try{
        let v=(0,context.damage)(t,m.damage);
        (0,context.log)(t.name+' · Inhibición: '+v+' daño.');
      }finally{
        context.normContext=old;
      }
      if(m.heal&&(0,context.alive)(t))(0,context.normSet)(t,'normHeal',{id},m.heal);
    }
    if(deficit>0&&(0,context.alive)(t))for(const id of Object.keys(t.normInterf||{})){
      let p=normOwner(id),r=normRank(p,'normInduce');
      if(r){
        let old=context.normContext;
        context.normContext=null;
        try{
          let v=(0,context.damage)(t,r===2?p.level+2:2);
          (0,context.log)(t.name+' · Inestabilidad inducida: '+v+' daño.');
        }finally{
          context.normContext=old;
        }
      }
    }
  }
  function beginNormalizationTurn(next, p){
    context.combatStatusSystem.expireNormalization(p);
    return next(p)
  }
  function normEnemyCast(e){
    if(e.owner57||(0,context.spent57)(e))return false;
    if(context.state.stage<=0||context.state.round%3!==0||e.sealed||(0,context.normMax)(e,'normNull'))return false;
    normInitEnemy(e,context.state.stage);
    let cost=1+(0,context.normMax)(e,'normInterf'),deficit=Math.max(0,cost-e.fv);
    e.fv=Math.max(0,e.fv-cost);
    (0,context.spent57)(e);
    normTrigger(e,deficit);
    if(deficit&&(0,context.alive)(e)){
      let v=(0,context.damage)(e,deficit);
      (0,context.log)(e.name+' · Sobreesfuerzo: '+v+' daño.');
    }
    return (0,context.alive)(e);
  }
  function normEnemyDamage(e,t,n,magic){
    if(e.ai62&&(0,context.distance)(e,t)===1){
      n+=(0,context.trait62)(e,'Segar');
      if(!magic&&e.super62){
        delete e.super62;
        n*=3
      }
    }
    n=(0,context.critical52)(e,n);
    if(e.equipmentDaze){n=Math.max(0,n-e.equipmentDaze);delete e.equipmentDaze;}
    let prior=context.normContext;
    context.normContext=magic?e:null;
    try{
      const saves=t.saves||0;
      const priorAttacker=context.baChallengeAttacker;
      let v;
      context.baChallengeAttacker=e;
      try{v=(0,context.damage)(t,n)}finally{context.baChallengeAttacker=priorAttacker;}
      if(v&&(0,context.alive)(e)&&e.vamp62&&(0,context.distance)(e,t)===1)(0,context.recover61)(e,Math.floor(v/2));
      if(!magic)(0,context.after62)(e,t,v);else if(v&&(0,context.alive)(e)&&(0,context.distance)(e,t)===1&&(0,context.trait62)(e,"Segar"))(0,context.recover61)(e,1);
      if(t.dodged&&t.saves<saves&&(0,context.combatRank)(t,'baReflex')>=2&&useCount(t.baCounterUsed)<(0,context.combatRank)(t,'baReflex')-1&&(0,context.alive)(e)){
        t.baCounterUsed=useCount(t.baCounterUsed)+1;
        context.normContext=prior;
        (0,context.log)(t.name+' activa Superreflejos.');
        (0,context.counterAttack)(t,e,0)
      }
      if(v>0&&(0,context.alive)(t)&&(0,context.iraRank)(t)===3){
        t.attacks=(t.attacks||0)+1;
        if(t.attacks%(0,context.getStats)(t).critEvery===0)t.baIraCrit=(t.baIraCrit||0)+1
      }
      return v
    }finally{
      context.normContext=prior;
    }
  }
  const normOptionsLayer = delegate => function(p){
    let a=delegate(p);
    return p.cls==='conjurador'&&(0,context.hasTalent)(p,'normality')&&!(p.level===1&&!p.id)&&!(0,context.needsTempest)(p)?a.concat(Object.keys(context.NORMAL_TAL).flatMap(k=>context.NORMAL_TAL[k][2]?[k,k+'2']:[k])):a
  };
  const normTalentLayer = delegate => function(p,k){
    let base=k.replace(/2$/,'');
    if(Object.hasOwn(context.NORMAL_TAL,base))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'normality')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,base));
    return delegate(p,k)
  };
  const normCanLayer = delegate => function(p,k){
    if(normBlocked(p,k))return false;
    if(context.NORMAL_ALL.includes(k)){
      if(!(0,context.personalUsable)(p)||p.actions<1||p.cls!=='conjurador'||!(0,context.hasTalent)(p,'normality')||!(0,context.rank)(p,k))return false;
      if(['interference','inhibition'].includes(k)&&p.used?.[k])return false;
      if(['banish','nullmagic'].includes(k)&&normCharges(p,k)>=normLimit(p,k))return false;
    }
    return delegate(p,k)
  };
  const normValidLayer = delegate => function(p,k,x,y){
    if(context.NORMAL_ALL.includes(k)){
      let t=(0,context.at)(x,y);
      if(!(0,context.canUseSkill)(p,k)||!(0,context.alive)(t)||(0,context.distance)(p,t)>(0,context.abilityRange)(p,k)+(context.aim44?.extra||0))return false;
      if(k==='purge')return (normEnemy(t)||t.id.startsWith('p'))&&(normEnemy(t)&&normSummon(t)||(0,context.normEffectOptions)(t,!normEnemy(t)).length>0);
      if(k==='banish')return normEnemy(t)&&normSummon(t);
      return normEnemy(t);
    }
    return delegate(p,k,x,y)
  };
  const normDescLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    switch(k){
      case'protoray':
        return `${n+1} daño base + arma y Astucia; +${n+2+(normRank(p,'normNeutral')?2:0)} contra barreras mágicas. −${normHealCut(p)} sanación recibida hasta tu próximo turno.${normRank(p,'normErosion')?' Erosión de voluntad: destruye 1 FV como máximo una vez por turno.':''}`;
      case'purge':
        return `Elimina hasta ${1+normRank(p,'normPurify')} efecto(s) mágico(s) elegido(s). Contra invocaciones enemigas: ${3+2*n} daño base + arma y Astucia. ${normFree(p,k)?'Próximo uso gratuito en FV.':''}`;
      case'banish':
        return `Destruye instantáneamente una invocación enemiga. Usos ${normCharges(p,k)}/${normLimit(p,k)} por combate.`;
      case'nullmagic':
        return `Impide lanzar magia hasta tu próximo turno. Usos ${normCharges(p,k)}/${normLimit(p,k)} por combate.`;
      case'interference':
        return `Coste de magia enemigo +${1+Number(n>=3)+Number(n>=5)} FV hasta tu próximo turno. Una vez por turno.`;
      case'inhibition':
        return `${n+1} daño base + arma y Astucia; próxima magia del objetivo provoca ${n+2+(normRank(p,'normRejection')?p.level:0)} daño. Una vez por turno.`;
    }
    return delegate(p,k,n)
  };
  const normDefLayer = delegate => function(p,k){
    let d=delegate(p,k);
    if(!d)return d;
    let cost=normFree(p,k)?0:d[3];
    if(normMagic(p,k)&&!['link','windcopy','headLash','waterArmLash'].includes(k))cost+=(0,context.normMax)(p,'normInterf');
    if(context.NORMAL_ALL.includes(k))return [d[0],d[1],d[2],cost,(0,context.skillDescription)(p,k)];
    return cost===d[3]?d:[d[0],d[1],d[2],cost,d[4]];
  };
  const normSpendLayer = delegate => function(p,k){
    let magic=normMagic(p,k),cost=(0,context.skillDef)(p,k)[3],free=normFree(p,k)||!!p.empower;
    let deficit=magic&&!free?Math.max(0,cost-p.fv):0;
    delegate(p,k);
    if(magic)normTrigger(p,deficit);
  };
  const normAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(!context.NORMAL_ALL.includes(k))return delegate(p,k,t,x,y,st);
    let n=(0,context.rank)(p,k)||1;
    p.normUsed??={};
    p.normUsed[k]=normCharges(p,k)+1;
    switch(k){
      case'protoray':
        {
          let extra=(0,context.normShield)(t)?n+2+(normRank(p,'normNeutral')?2:0):0;
          if(normSummon(t)&&normRank(p,'normDemat'))extra+=p.level;
          (0,context.hurt)(p,t,2+extra);
          if((0,context.alive)(t)&&!t.dodged){
            (0,context.normSet)(t,'normHeal',p,normHealCut(p));
            normDrain(p,t);
          }
          return;
        }
      case'purge':
        if(normEnemy(t)&&normSummon(t))(0,context.hurt)(p,t,4+n+(normRank(p,'normDemat')===2?p.level:0));else (0,context.normPurge)(p,t,context.normChoice);
        return;
      case'banish':
        t.hp=0;
        (0,context.log)(p.name+' destierra a '+t.name+'.');
        return;
      case'nullmagic':
        (0,context.normSet)(t,'normNull',p,1);
        (0,context.log)(t.name+' no puede usar magia hasta el siguiente turno de '+p.name+'.');
        return;
      case'interference':
        p.used[k]=true;
        (0,context.normSet)(t,'normInterf',p,1+Number(n>=3)+Number(n>=5));
        (0,context.log)(t.name+' · Interferencia: +'+(0,context.normMax)(t,'normInterf')+' FV de coste.');
        return;
      case'inhibition':
        p.used[k]=true;
        (0,context.hurt)(p,t,2);
        if((0,context.alive)(t)&&!t.dodged)(t.normMark??={})[p.id]={damage:n+2+(normRank(p,'normRejection')?p.level:0),heal:normRank(p,'normRejection')===2?normHealCut(p):0};
        return;
    }
  };
  const normActLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected,t=(0,context.at)(x,y);
    if(k==='purge'&&(0,context.valid)(p,k,x,y)&&!normSummon(t)){
      let opts=(0,context.normEffectOptions)(t,!normEnemy(t));
      if(opts.length>1&&context.normTarget!==t.id){
        context.normTarget=t.id;
        context.normChoice=opts.slice(0,1+normRank(p,'normPurify')).map(o=>o.k);
        (0,context.render)();
        return;
      }
      if(context.normTarget!==t.id){
        context.normChoice=null;
        context.normTarget=null;
      }else if(!context.normChoice?.length)return;
    }
    let prior=context.normContext;
    if(normMagic(p,k))context.normContext=p;
    try{
      return delegate(x,y)
    }finally{
      context.normContext=prior;
      context.normChoice=null;
      context.normTarget=null;
    }
  };
  const normHitLayer = delegate => function(f,t){
    if(f.element!=='normality')return delegate(f,t);
    let p=normOwner(f.owner);
    if(!p||!(0,context.alive)(t))return;
    (0,context.normSet)(t,'normWeak',p,1);
    if(normRank(p,'normFangs')){
      let a=(0,context.normEffectOptions)(t,false)[0];
      if(a){
        a.clear();
        (0,context.log)(f.name+' purga '+a.label+' de '+t.name+'.');
      }
      if(normRank(p,'normFangs')===2&&normSummon(t))(0,context.damage)(t,p.level);
    }
    if(p.normBiteReady&&!p.normBiteUsed&&(0,context.alive)(t)){
      p.normBiteReady=false;
      p.normBiteUsed=true;
      (0,context.normSet)(t,'normNull',p,1);
      (0,context.log)(f.name+' · Mordedura anuladora.');
    }
  };
  function resetNormalityEncounter(){
    for(const p of context.state.party){
      for(const k of ['normHeal','normWeak','normNull','normInterf','normMark','normRootMagic'])delete p[k];
      p.normUsed={};
      p.normBiteUsed=false;
      p.normBiteReady=false;
    }
    context.normTarget=null;
    context.normChoice=null;
  }
  const normChaosLayer = delegate => function(p){
    let c=context.normContext;
    context.normContext=null;
    try{
      return delegate(p)
    }finally{
      context.normContext=c
    }
  };
  return {
    normRank,
    normOptionsLayer,
    normTalentLayer,
    normOwner,
    normSummon,
    normEnemy,
    normShield,
    normHealCut,
    normFV,
    normInitEnemy,
    normDrain,
    normCharges,
    normLimit,
    normFree,
    normMagic,
    normBlocked,
    normCanLayer,
    normValidLayer,
    normDescLayer,
    normDefLayer,
    normTrigger,
    normSpendLayer,
    normAdvancedLayer,
    normActLayer,
    normHitLayer,
    beginNormalizationTurn,
    normEnemyCast,
    normEnemyDamage,
    resetNormalityEncounter,
    normChaosLayer
  };
}
