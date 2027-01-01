import { BARYON_SPECIALIZATION_LEVELS, TEMPEST_LEVEL } from '../data/player-progression.mjs';
// Reglas de Barión: Tempestad y Confluencia.
export function createBaryonTempest(context) {
  function stormRank(p,k){
    return p?.cls==='conjurador'?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  const STORM_STANDARD = ()=>Object.fromEntries(Object.entries(context.CJ_SPEC).map(([e,v])=>[v.skill,e]));
  function stormBaseKey(k){
    return k==='waterArmLash'?'waterlash':k
  }
  function stormCombo(p,k){
    k=stormBaseKey(k);
    return p?.cls==='conjurador'&&(0,context.specs)(p).length>=2&&(0,context.freeElement)(p,k)&&(p.talTurn?.stormCombos||0)<1+stormRank(p,'stormFlow')
  }
  function stormAmmoNeeded(p,k){
    return (stormCombo(p,k)||k==='dragonbreath')&&(0,context.hasTalent)(p,'frost')&&(0,context.frostAmmoOptions)(p).length>0
  }
  function stormAmmo(p){
    return (0,context.frostSelected)(p)
  }
  function stormBreathCost(p){
    let a=(0,context.specs)(p).map(e=>(0,context.rankedFVCost)(p,context.CJ_SPEC[e].skill));
    return Math.max(1,...a)+(0,context.normMax)(p,'normInterf')
  }
  function stormComboRange(p,k,f=null){
    if(k==='dragonbreath')return f?.range||1;
    k=stormBaseKey(k);
    if(k==='vortex')return (0,context.getStats)(p).move+(0,context.rank)(p,'vortex')+1;
    if(k==='frostshot'){
      let a=stormAmmo(p);
      return a?(0,context.ammoRange)(p,a):Math.max(0,...(0,context.frostAmmoOptions)(p).map(a=>(0,context.ammoRange)(p,a)))
    }
    if(k==='poisonblade'){
      let a=(0,context.wildSelected)(p);
      return a?(0,context.ammoRange)(p,a):Math.max(0,...(0,context.wildAmmoOptions)(p).map(a=>(0,context.ammoRange)(p,a)))
    }
    return (0,context.abilityRange)(p,k)
  }
  function stormComponents(p,k,t,source=p,breath=false,resonance=0){
    let els=(0,context.specs)(p),a=els.includes('frost')?stormAmmo(p):null;
    let r=e=>(0,context.rank)(p,context.CJ_SPEC[e].skill)||1,base=0,st=(0,context.getStats)(p),old=p.casting,crit=(p.attacks+1)%st.critEvery===0,air=els.includes('air'),area=air?context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(source,e)<=st.move+r('air')+1):[],airBonus=(0,context.airRank)(p,'turbulence')&&area.length>=((0,context.airRank)(p,'turbulence')===2?2:3)?1:0,airBase=air?r('air')+1+airBonus:0;
    if(els.includes('fire')){
      let z=(0,context.fireRank)(p,'pyroclast');
      base+=r('fire')+2+(z&&(0,context.pendingBurn)(t)?(z===2?p.level+2:2):0)
    }
    if(els.includes('water'))base+=r('water')+2;
    if(els.includes('earth')){
      base+=r('earth')+1+(p.earthRetReady?p.level:0);
      p.earthRetReady=false;
    }
    if(els.includes('wild')){
      base+=r('wild')+1;
    }
    if(els.includes('frost')){
      if(a){
        base+=(0,context.ammoDamage)(p,a,false,air)+r('frost')-1-(0,context.weaponPower)(p,'stormCombined');
        (0,context.frostAmmoConsume)(p,a);
      }else{
        base+=r('frost');
      }
    }
    if(els.includes('electric')){
      base+=r('electric')+1;
    }
    if(els.includes('normality'))base+=r('normality')+1+((0,context.normShield)(t)?r('normality')+2+((0,context.normRank)(p,'normNeutral')?2:0):0)+((0,context.normSummon)(t)&&(0,context.normRank)(p,'normDemat')?p.level:0);
    if(els.includes('distortion')){
      let z=(0,context.distRank)(p,'distInner');
      base+=r('distortion')+(z?Math.floor((0,context.chaosCount)(p)/(z===2?2:3)):0)
    }
    if(area.includes(t))base+=airBase;
    (0,context.log)(p.name+' · '+(breath?'Aliento de tempestad':'Confluencia elemental')+': '+els.map(e=>context.CJ_SPEC[e].name).join(' + ')+'.');
    if(!breath&&(0,context.contactSkill)(stormBaseKey(k)))base+=(0,context.spectralStrike)(p,t,k)+(!air?(0,context.skillPower)(p,stormBaseKey(k))-(0,context.weaponPower)(p,'stormCombined'):0);
    base+=resonance;
    let v=0,rawPrimary=0;
    if(base>0){
      let wb=els.includes('water')||els.includes('earth')?(0,context.waterBonus)({...p,casting:els.includes('water')?'waterlash':'stonehit'},t,crit):{bonus:0,ignore:0};
      p.casting='stormCombined';
      try{
        v=(0,context.hurt)(p,t,base+wb.bonus,wb.ignore,true,true,raw=>{rawPrimary=raw})
      }finally{
        p.casting=old;
      }
    }
    if(!t.dodged&&v>0&&els.includes('electric')){
      (0,context.chainLightning)(p,t,rawPrimary,(0,context.electricChainTargets)(r('electric')),'Confluencia eléctrica');
    }
    if((0,context.alive)(t)&&!t.dodged){
      if(els.includes('earth'))t.earthTaunt=p.id;
      if(els.includes('wild')&&v>0)(0,context.wildPoisonAdd)(p,t,crit?1+(0,context.wildRank)(p,'wildIntox'):1);
      if(els.includes('frost')&&v>0)(0,context.frostChillApply)(t,1);
      if(els.includes('normality')){
        (0,context.normSet)(t,'normHeal',p,(0,context.normHealCut)(p));
        (0,context.normDrain)(p,t)
      }
      if(els.includes('distortion'))(0,context.distAdd)(p,t,1+(crit?(0,context.distRank)(p,'distCrit'):0));
      if(els.includes('fire')&&crit&&v>0){
        p.casting='fireball';
        try{
          (0,context.fireCritical)(p,t)
        }finally{
          p.casting=old;
        }
      }
    }
    for(const e of area){
      if(e!==t&&(0,context.alive)(e))(0,context.airDamage)(p,e,airBase+(0,context.weaponPower)(p,'vortex')+(0,context.area58)(p)+(p.castBonus||0),'Ciclón');
      if((0,context.alive)(e)&&(0,context.airRank)(p,'whirlwind')&&(0,context.airZone)(p)&&(0,context.distance)(e,(0,context.airZone)(p))<=1){
        let w=(p.talTurn??={}).whirlwind??={};
        if(!w[e.id]){
          w[e.id]=true;
          (0,context.airZoneTick)((0,context.airZone)(p),e,'extra')
        }
      }
    }
    if(air)(0,context.tailwindProc)(p,area);
  }
  function beginStormTurn(next, p){
    if(!(0,context.alive)(p))return;
    next(p);
    if((0,context.alive)(p)&&p.cls==='conjurador'){
      for(const f of (0,context.stormPets)(p)){
        (0,context.petReset)(p,f);
        if((0,context.petHas)(f,'earth'))f.earthGuard=0;
      }
      p.talTurn.stormCombos=0;
    }
  }
  const stormTalentOptionsLayer = delegate => function(p){
    let a=delegate(p);
    if(p.cls!=='conjurador'||(p.level===1&&!p.id))return a;
    if((0,context.needsTempest)(p)){
      return (0,context.specs)(p).length<3?Object.keys(context.CJ_SPEC).filter(k=>!(0,context.hasTalent)(p,k)&&!(0,context.distOpposed)(p,k)):['tempestSpec'];
    }
    if(p.level>=BARYON_SPECIALIZATION_LEVELS[1])a.push('multiBond');
    if(p.level>=BARYON_SPECIALIZATION_LEVELS[2])a.push('multiBond2');
    if(p.level>=TEMPEST_LEVEL&&(0,context.hasTalent)(p,'tempestSpec'))for(const [k,v] of Object.entries(context.TEMPEST_TAL))if(k!=='multiBond'){
      a.push(k);
      if(v[2])a.push(k+'2');
    }
    return [...new Set(a)]
  };
  const stormCanTalentLayer = delegate => function(p,k){
    if(p.cls!=='conjurador')return delegate(p,k);
    if(k==='tempestSpec')return p.level>=TEMPEST_LEVEL&&(0,context.specs)(p).length===3&&!(0,context.hasTalent)(p,k);
    if((0,context.needsTempest)(p))return !!context.CJ_SPEC[k]&&(0,context.specs)(p).length<3&&!(0,context.hasTalent)(p,k)&&!(0,context.distOpposed)(p,k);
    let b=k.replace(/2$/,'');
    if(Object.hasOwn(context.TEMPEST_TAL,b)){
      return (0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,b));
    }
    return delegate(p,k)
  };
  const stormSpecsLayer = delegate => function(p,legacy=false){
    return delegate(p,legacy)&&(!(0,context.hasTalent)(p,'tempestSpec')||(0,context.specs)(p).length===3)
  };
  const stormDefLayer = delegate => function(p,k){
    if(k==='invokedragon'){
      let used=p.dragonUsed||0;
      return [context.S[k][0],'empty',(0,context.abilityRange)(p,k),3-Number(used===1&&stormRank(p,'stormRebirth')===2)+(0,context.normMax)(p,'normInterf'),context.S[k][4]+' · '+(0,context.specs)(p).map(e=>context.CJ_SPEC[e].name).join(' + ')]
    }
    if(k==='dragonbreath')return [context.S[k][0],'enemy',(0,context.stormSelectedPet)(p)?.range||1,stormBreathCost(p),context.S[k][4]];
    let d=delegate(p,k);
    if(!d)return d;
    if(stormCombo(p,k)){
      let tune=(p.stormCombats||0)<stormRank(p,'stormTune')?1:0;
      return [d[0]+' · Confluencia','enemy',stormComboRange(p,k),Math.max(0,d[3]-tune),d[4]+' · Combina '+(0,context.specs)(p).map(e=>context.CJ_SPEC[e].name).join(' + ')+((0,context.hasTalent)(p,'frost')&&!(0,context.frostAmmoOptions)(p).length?' · Sin munición arrojadiza: Frío no usa proyectil.':'')]
    }
    ;
    return d
  };
  const stormValidLayer = delegate => function(p,k,x,y){
    if(['famMove','famHit','dragonbreath'].includes(k)){
      let f=(0,context.stormSelectedPet)(p),t=(0,context.at)(x,y);
      if(!(0,context.canUseSkill)(p,k)||!f)return false;
      if(k==='famMove')return (0,context.petHas)(f,'air')?(0,context.free)(x,y)&&(0,context.distance)(f,{x,y})<=f.move:(0,context.reachable)(f,f.move).some(c=>c.x===x&&c.y===y);
      return (0,context.alive)(t)&&(0,context.normEnemy)(t)&&(0,context.distance)(f,t)<=f.range&&(!stormAmmoNeeded(p,k)||!!stormAmmo(p));
    }
    if(k==='invokedragon')return (0,context.canUseSkill)(p,k)&&(0,context.free)(x,y)&&(0,context.distance)(p,{x,y})<=(0,context.abilityRange)(p,k);
    if(stormCombo(p,k)){
      if(!(0,context.canUseSkill)(p,k)||!(0,context.personalUsable)(p)||(0,context.normBlocked)(p,k)||p.actions<1&&k!=='waterArmLash'||stormAmmoNeeded(p,k)&&!stormAmmo(p))return false;
      let t=(0,context.at)(x,y);
      return (0,context.alive)(t)&&(0,context.normEnemy)(t)&&(0,context.distance)(p,t)<=stormComboRange(p,k)
    }
    return delegate(p,k,x,y)
  };
  const stormAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(k.startsWith('familiar_')){
      (0,context.stormSpawn)(p,k,x,y);
      return
    }
    if(k==='invokedragon'){
      p.dragonUsed=(p.dragonUsed||0)+1;
      if(!(0,context.failedSummon)(p,x,y))(0,context.stormSpawn)(p,k,x,y);
      return
    }
    if(stormCombo(p,k)){
      p.talTurn??={};
      p.talTurn.stormCombos=(p.talTurn.stormCombos||0)+1;
      p.stormCombats=(p.stormCombats||0)+1;
      stormComponents(p,k,t);
      return;
    }
    return delegate(p,k,t,x,y,st)
  };
  const stormActLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(['famMove','famHit','dragonbreath'].includes(k)){
      if(!(0,context.valid)(p,k,x,y))return;
      let f=(0,context.stormSelectedPet)(p);
      if(k==='famMove'){
        f.airTravel=(0,context.distance)(f,{x,y});
        f.x=x;
        f.y=y;
        f.moved=true;
        (0,context.log)(f.name+' se mueve.')
      }else if(k==='famHit')(0,context.petAttack)(p,f,(0,context.at)(x,y));else{
        p.fv-=stormBreathCost(p);
        (0,context.normTrigger)(p,0);
        p.dragonBreaths=(p.dragonBreaths||0)+1;
        (0,context.petSpend)(p,f);
        let old=context.normContext;
        context.normContext=p;
        try{
          if((0,context.alive)(p)&&(0,context.alive)(f))stormComponents(p,k,(0,context.at)(x,y),f,true,(0,context.petResonance)(p,f,(0,context.at)(x,y)))
        }finally{
          context.normContext=old
        }
      }
      context.selected='move';
      context.wildChoice=null;
      (0,context.check)();
      (0,context.save)();
      (0,context.render)();
      return;
    }
    if(k==='waterArmLash'&&stormCombo(p,k)){
      if(!(0,context.valid)(p,k,x,y))return;
      p.waterArmUsed=true;
      p.actions++;
      context.selected='waterlash';
      return delegate(x,y)
    }
    return delegate(x,y)
  };
  function resetTempestEncounter(){
    for(const p of context.state.party){
      p.stormCombats=0;
      p.dragonUsed=0;
      p.dragonBreaths=0;
      p.dragonGrace=false;
      p.familiarChosen=null;
    }
  }
  function cleanupTempest(){
    if(context.state?.phase==='battle')for(const f of context.state.fam)if(f.manual&&!f.herbal&&!(0,context.alive)(context.state.party.find(p=>p.id===f.owner)))f.hp=0;
  }
  return {
    stormRank,
    stormTalentOptionsLayer,
    stormCanTalentLayer,
    stormSpecsLayer,
    STORM_STANDARD,
    stormBaseKey,
    stormCombo,
    stormAmmoNeeded,
    stormAmmo,
    stormBreathCost,
    stormComboRange,
    stormDefLayer,
    stormValidLayer,
    stormComponents,
    stormAdvancedLayer,
    stormActLayer,
    beginStormTurn,
    resetTempestEncounter,
    cleanupTempest
  };
}
