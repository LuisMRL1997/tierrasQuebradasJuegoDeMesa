// Éter: escudos y conservación.
export function createEtherProtection(context) {
  function evShieldSet(p,t,prot,dur,repair=false){
    let s=t.evShield;
    if(repair&&s?.dur>0){
      s.dur=Math.min(s.max,s.dur+dur);
      (0,context.log)(t.name+' restaura su Escudo a '+s.dur+'/'+s.max+'.');
      return;
    }
    t.evShield={owner:p.id,prot,dur,max:dur};
    (0,context.log)(t.name+' · Escudo '+prot+' protección / '+dur+' durabilidad.');
  }
  function evShieldAbsorb(t,v){
    let s=t.evShield;
    if(!s?.dur||context.evPeriodic||context.wildPeriodic)return {v,broken:null};
    let n=Math.max(0,v-s.prot);
    s.dur--;
    let broken=null;
    if(s.dur<=0){
      broken=s;
      delete t.evShield;
      (0,context.log)(t.name+' · Escudo destruido.');
    }
    return {v:n,broken};
  }
  function evShieldBurst(t,s){
    if(!s||context.evAttackShieldOwner!==s.owner)return;
    let p=(0,context.evOwner)(s.owner),r=(0,context.evRank)(p,'evBurst');
    if(!r)return;
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(t,e)<=r)){
      evTick(e,p.level+(r===2?2:0),'Escudo resonante');
    }
  }
  function evPreserve(t){
    if(t.fallen31||(0,context.alive)(t)||!t.evPreserve)return;
    let q=t.evPreserve;
    delete t.evPreserve;
    let p=(0,context.evOwner)(q.owner),r=(0,context.evRank)(p,'evFortitude');
    t.hp=Math.min((0,context.getStats)(t).hp,r?p.level:1);
    if(r===2)t.fv=Math.min((0,context.getStats)(t).fv,t.fv+1);
    (0,context.log)(t.name+' sobrevive gracias a Preservación.');
  }
  function evTick(t,n,label){
    if(!(0,context.alive)(t)||n<=0)return 0;
    let old=context.evPeriodic,wp=context.wildPeriodic,ctx=context.normContext;
    context.evPeriodic=true;
    context.wildPeriodic=true;
    context.normContext=null;
    try{
      let v=(0,context.damage)(t,n,t.armor||0);
      (0,context.log)(t.name+' · '+label+': '+v+' daño.');
      return v;
    }finally{
      context.evPeriodic=old;
      context.wildPeriodic=wp;
      context.normContext=ctx;
    }
  }
  const evNormShieldLayer = delegate => function(t){
    return delegate(t)||!!t.evShield?.dur
  };
  return {
    evShieldSet,
    evShieldAbsorb,
    evShieldBurst,
    evPreserve,
    evTick,
    evNormShieldLayer
  };
}
