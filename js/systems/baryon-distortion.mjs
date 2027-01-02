import { isRegionBoss } from '../data/region-foes.mjs';
import { isCrownRat } from './rat-summons.mjs';
// Reglas de Barión: Disformidad y mutaciones.
export function createBaryonDistortion(context) {
  function distRank(p,k){
    return p?.cls==='conjurador'&&(0,context.hasTalent)(p,'distortion')?((0,context.hasTalent)(p,k+'2')?2:(0,context.hasTalent)(p,k)?1:0):0
  }
  function distOpposed(p,k){
    return k==='normality'&&(0,context.hasTalent)(p,'distortion')||k==='distortion'&&(0,context.hasTalent)(p,'normality')
  }
  function distOwner(id){
    return context.state?.party?.find(p=>p.id===id)
  }
  function distCount(t){
    return Math.min(5,(0,context.markCount)(t))
  }
  function distSource(t,i){
    return distOwner(t.distSources?.[i])
  }
  function distDamageCut(t){
    return distCount(t)>=1?1+Number(distRank(distSource(t,0),'distDegeneration')>0):0
  }
  function distMoveCut(t){
    return distCount(t)>=2?1+Number(distRank(distSource(t,1),'distDegeneration')===2):0
  }
  function distBoss(t){
    return t.id?.startsWith('e')&&(t.aberration===false||isRegionBoss(t))
  }
  function distOwn(p,t){
    return !!t&&(0,context.alive)(t)&&t.id.startsWith('f')&&t.owner===p.id&&!t.herbal&&!t.spider&&!isCrownRat(t)
  }
  function distExtra(p){
    return context.state.fam.filter(f=>f.owner===p.id&&f.distExtra&&(0,context.alive)(f))
  }
  function distDemons(p){
    return distExtra(p).filter(f=>f.distExtra==='demon')
  }
  function distId(prefix){
    context.state.distSerial=(context.state.distSerial||0)+1;
    return prefix+context.state.distSerial
  }
  function distSpawn(p,x,y,type='demon',n=1,stats=null){
    if(!(0,context.alive)(p)||!(0,context.free)(x,y))return null;
    let b=(0,context.conjMastery)(p),m=distRank(p,'distMonster'),hp=type==='mutant'?3+b+(m?p.level:0):2+b+n-1,dmg=type==='mutant'?2+b+(m===2?p.level:0):2+b+n-1;
    if(stats){
      hp=stats.hp+b;
      dmg=stats.dmg+b
    }
    let f={id:distId('fd'),owner:p.id,name:type==='mutant'?'Mutante':'Demonio menor',icon:type==='mutant'?'🧟':'👹',distExtra:type,magicalSummon:true,manual:true,x,y,hp,max:hp,dmg,move:2,range:1,armor:0,acted:false,moved:false};
    context.state.fam.push(f);
    (0,context.log)(p.name+' invoca a '+f.name+'.');
    return f
  }
  function distClamp(t){
    if(t.id.startsWith('p')){
      let s=(0,context.getStats)(t);
      t.fv=Math.min(t.fv,s.fv);
      if((0,context.current)()===t&&distCount(t)>=4)t.actions=Math.min(t.actions,s.actions);
    }else if(t.id.startsWith('e')){
      (0,context.normInitEnemy)(t,context.state.stage);
      t.distBaseFV??=t.maxFV;
      t.maxFV=Math.max(0,t.distBaseFV-Number(distCount(t)>=3));
      t.fv=Math.min(t.fv,t.maxFV);
    }
  }
  function distTransform(p,t){
    if(!(0,context.alive)(t)||distBoss(t))return;
    let x=t.x,y=t.y;
    if(t.id.startsWith('e')){
      if(!(0,context.alive)(p))return;
      t.hp=0;
      t.wildDeathDone=true;
      t.distConverted=true;
      delete t.distProgress;
      let f=distSpawn(p,x,y,'mutant');
      if(f)(0,context.log)(t.name+' sufre una mutación completa y pasa al servicio de '+p.name+'.');
    }else if(t.id.startsWith('p')){
      let s=(0,context.getStats)(t),hp=Math.max(1,t.hp);
      let e={...(0,context.summon53)(),id:distId('eMutant'),name:'Mutante de '+t.name,x,y,hp,max:hp,dmg:Math.max(1,s.dmg),armor:0,range:1,stun:0,root:0,corrupt:0,aberration:true,magicalSummon:true,distFormer:t.id,maxFV:0,fv:0};
      t.hp=0;
      t.actions=0;
      t.distHostile=e.id;
      context.state.enemies.push(e);
      for(const f of context.state.fam.filter(f=>f.owner===t.id&&(0,context.alive)(f))){
        f.hp=0;
        if(f.herbal)(0,context.lastFlower)(f);
      }
      (0,context.log)(t.name+' se transforma en un mutante hostil al grupo.');
    }
  }
  function distAdd(p,t,n=1){
    if(!(0,context.alive)(t)||!p||!t.id?.match(/^[ep]/))return 0;
    let added=0,limit=distBoss(t)?4:5;
    t.distSources??=Array(distCount(t)).fill(null);
    for(let i=0;i<n&&(0,context.alive)(t)&&distCount(t)<limit;i++){
      let count=distCount(t)+1;
      t.distortionMarks=count;
      t.distSources[count-1]=p.id;
      added++;
      distClamp(t);
      (0,context.log)(t.name+' · Disformidad '+count+'/5: '+['Debilitamiento','Atrofia','Degeneración','Desfiguración','Mutación completa'][count-1]+'.');
      if(count===5)distTransform(p,t);
    }
    return added
  }
  function distProgress(t){
    if(!(0,context.alive)(t))return;
    for(const id of Object.keys(t.distProgress||{})){
      if(!(0,context.alive)(t))break;
      let p=distOwner(id);
      if((0,context.alive)(p))distAdd(p,t,2);else delete t.distProgress[id];
    }
  }
  function distDeath(t){
    if(!t?.id?.startsWith('e')||(0,context.alive)(t)||t.distConverted||t.distDeathDone)return;
    t.distDeathDone=true;
    if(!distCount(t))return;
    for(const id of new Set(t.distSources||[])){
      let p=distOwner(id),r=distRank(p,'distContagion');
      if(!(0,context.alive)(p)||!r)continue;
      let a=context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,t)<=1).sort((a,b)=>a.hp-b.hp||a.id.localeCompare(b.id));
      for(const e of r===1?a.slice(0,1):a)distAdd(p,e);
    }
  }
  function beginDistortionTurn(next, p){
    if(!(0,context.alive)(p))return;
    for(const f of context.state.fam.filter(f=>f.owner===p.id&&(0,context.alive)(f))){
      if(f.distBuff&&--f.distBuff.turns<=0){
        let b=f.distBuff;
        f.max-=b.hp;
        f.hp=Math.min(f.hp,f.max);
        f.dmg-=b.dmg;
        f.move-=b.move;
        delete f.distBuff;
      }
      if(f.distExtra){
        f.acted=false;
        f.moved=false;
      }
    }
    next(p);
    if((0,context.alive)(p))p.actions=Math.min(p.actions,(0,context.getStats)(p).actions)
  }
  function distAuto(p,f){
    if(!(0,context.alive)(p)||!(0,context.alive)(f)||f.acted)return;
    let targets=context.state.enemies.filter(context.alive);
    if(!targets.length)return;
    let nearest=()=>context.state.enemies.filter(context.alive).sort((a,b)=>(0,context.distance)(f,a)-(0,context.distance)(f,b)||a.hp-b.hp)[0],t=nearest();
    if(!f.moved&&(0,context.distance)(f,t)>f.range){
      let c=(0,context.familiarDestination)(f,targets);
      if(c){
        f.x=c.x;
        f.y=c.y;
        f.moved=true;
      }
    }
    t=nearest();
    f.acted=true;
    if(t&&(0,context.distance)(f,t)<=f.range){
      let v=(0,context.damage)(t,f.dmg);
      (0,context.log)(f.name+' inflige '+v+' daño a '+t.name+'.');
    }
  }
  function endDistortionTurn(next){
    if(context.state?.phase==='battle'&&!(0,context.current)()?.windPending){
      let p=(0,context.current)();
      if((0,context.alive)(p)){
        for(const f of distExtra(p))distAuto(p,f);
        distProgress(p);
      }
    }
    return next()
  }
  function distRestoreFormer(t,e){
    t.hp=(0,context.alive)(e)?Math.min((0,context.getStats)(t).hp,e.hp):0;
    t.distortionMarks=0;
    t.distSources=[];
    delete t.distHostile;
    t.x=e.x;
    t.y=e.y;
    e.hp=0;
    e.distConverted=true;
    e.wildDeathDone=true;
    (0,context.log)(t.name+(t.hp?' recupera su forma original.':' no sobrevive a su mutación.'));
  }
  const distOptionsLayer = delegate => function(p){
    let a=delegate(p);
    if(p.cls!=='conjurador'||(p.level===1&&!p.id))return a;
    return a.filter(k=>!distOpposed(p,k)).concat((0,context.hasTalent)(p,'distortion')&&!(0,context.needsTempest)(p)?Object.keys(context.DIST_TAL).flatMap(k=>[k,k+'2']):[])
  };
  const distTalentLayer = delegate => function(p,k){
    if(p.id&&distOpposed(p,k))return false;
    let b=k.replace(/2$/,'');
    if(Object.hasOwn(context.DIST_TAL,b))return p.cls==='conjurador'&&(0,context.hasTalent)(p,'distortion')&&!(0,context.needsTempest)(p)&&(0,context.talentOptions)(p).includes(k)&&!(0,context.hasTalent)(p,k)&&(!k.endsWith('2')||(0,context.hasTalent)(p,b));
    return delegate(p,k)
  };
  const distSpecsLayer = delegate => function(p,legacy){
    return delegate(p,legacy)&&!((0,context.hasTalent)(p,'normality')&&(0,context.hasTalent)(p,'distortion'))
  };
  const distEnemyMoveLayer = delegate => function(e){
    return Math.max(1,delegate(e)-distMoveCut(e))
  };
  const distEnemyDmgLayer = delegate => function(e,t,n,magic){
    return delegate(e,t,Math.max(0,n-distDamageCut(e)),magic)
  };
  const distEnemyCastLayer = delegate => function(e){
    return distBoss(e)&&distCount(e)>=4?false:delegate(e)
  };
  const distCanLayer = delegate => function(p,k){
    if(context.DIST_ALL.includes(k)){
      if(!(0,context.personalUsable)(p)||p.actions<1||p.cls!=='conjurador'||!(0,context.hasTalent)(p,'distortion')||!(0,context.rank)(p,k)||(0,context.normBlocked)(p,k))return false;
      if(k==='chaosblast'&&p.distBlastUsed)return false;
      if(k==='summondemon'&&distDemons(p).length>=1+distRank(p,'distLegion'))return false;
      if(['corruption','demonsacrifice','unstablemutation','progressivecorruption'].includes(k)&&p.used?.[k])return false;
    }
    return delegate(p,k)
  };
  const distValidLayer = delegate => function(p,k,x,y){
    if(context.DIST_ALL.includes(k)){
      if(!(0,context.canUseSkill)(p,k)||(0,context.distance)(p,{x,y})>(0,context.abilityRange)(p,k))return false;
      let t=(0,context.at)(x,y);
      if(k==='summondemon')return (0,context.free)(x,y);
      if(k==='demonsacrifice'||k==='unstablemutation')return distOwn(p,t)&&(k!=='unstablemutation'||!t.distBuff);
      if(!(0,context.alive)(t)||!t.id.startsWith('e'))return false;
      if(k==='progressivecorruption')return !t.distProgress?.[p.id];
      return true;
    }
    return delegate(p,k,x,y)
  };
  const distDescLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    switch(k){
      case'curse':
        return `${n} daño base + arma y Astucia; aplica una marca de Disformidad. Caos interior: +${distRank(p,'distInner')?Math.floor((0,context.chaosCount)(p)/(distRank(p,'distInner')===2?2:3)):0} daño.`;
      case'chaosblast':
        return `${2*n+1} daño base + arma y Astucia, ${3+Number(distRank(p,'distChaos')>0)} marcas. Una vez por combate.`;
      case'summondemon':
        return `Invoca demonio con ${n+1+(0,context.conjMastery)(p)} PS y daño. Máximo ${1+distRank(p,'distLegion')} simultáneos; cada uno necesita 1 FV disponible.`;
      case'corruption':
        return `${n+1} daño base + arma y Astucia; +${2+Number(distRank(p,'distDecay')>0)} por marca. Una vez por turno.`;
      case'demonsacrifice':
        return `Sacrifica una criatura propia: ${2*n+2} daño base + arma y Astucia en radio ${1+Number(distRank(p,'distOffering')===2)}. Una vez por turno.`;
      case'unstablemutation':
        return `+${n+1} PS y daño a una criatura propia durante ${distRank(p,'distEvolve')?2:1} turno(s). Una vez por turno.`;
      case'progressivecorruption':
        return 'El objetivo recibe 2 marcas al final de cada uno de sus turnos. No se acumula consigo misma; dura hasta ser purgada, morir o transformarse. Una vez por turno.';
    }
    return delegate(p,k,n)
  };
  const distDefLayer = delegate => function(p,k){
    let d=delegate(p,k);
    return context.DIST_ALL.includes(k)?[d[0],d[1],(0,context.abilityRange)(p,k),d[3],(0,context.skillDescription)(p,k)]:d
  };
  const distAdvancedLayer = delegate => function(p,k,t,x,y,st){
    if(!context.DIST_ALL.includes(k)){
      delegate(p,k,t,x,y,st);
      if(k==='familiar_distortion'){
        let f=(0,context.familiarOf)(p),r=distRank(p,'distSuperior');
        if(f&&r){
          f.hp+=p.level;
          f.max+=p.level;
          f.dmg+=Number(r===2);
        }
      }
      return;
    }
    let n=(0,context.rank)(p,k)||1;
    switch(k){
      case'curse':
        {
          let crit=(p.attacks+1)%st.critEvery===0,r=distRank(p,'distInner');
          (0,context.hurt)(p,t,1+(r?Math.floor((0,context.chaosCount)(p)/(r===2?2:3)):0));
          if((0,context.alive)(t)&&!t.dodged)distAdd(p,t,1+(crit?distRank(p,'distCrit'):0));
          return;
        }
      case'chaosblast':
        p.distBlastUsed=true;
        (0,context.hurt)(p,t,n+2+(distRank(p,'distChaos')===2?p.level:0));
        if((0,context.alive)(t)&&!t.dodged)distAdd(p,t,3+Number(distRank(p,'distChaos')>0));
        return;
      case'summondemon':
        if(!(0,context.failedSummon)(p,x,y))distSpawn(p,x,y,'demon',n);
        return;
      case'corruption':
        p.used[k]=true;
        (0,context.hurt)(p,t,2+distCount(t)*(2+Number(distRank(p,'distDecay')>0)));
        if(!(0,context.alive)(t)&&!t.distConverted&&distRank(p,'distDecay')===2)p.fv=Math.min((0,context.getStats)(p).fv,p.fv+1);
        return;
      case'demonsacrifice':
        {
          p.used[k]=true;
          t.hp=0;
          let r=distRank(p,'distOffering'),d=2*n+2+(0,context.weaponPower)(p)+(0,context.area58)(p)+(p.castBonus||0)+(r?p.level:0);
          for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(t,e)<=1+Number(r===2)))(0,context.airDamage)(p,e,d,'Sacrificio demoníaco');
          return;
        }
      case'unstablemutation':
        {
          p.used[k]=true;
          let b=n+1,m=Number(distRank(p,'distEvolve')===2);
          t.distBuff={hp:b,dmg:b,move:m,turns:distRank(p,'distEvolve')?2:1};
          t.max+=b;
          t.hp+=b;
          t.dmg+=b;
          t.move+=m;
          return;
        }
      case'progressivecorruption':
        p.used[k]=true;
        (t.distProgress??={})[p.id]=true;
        (0,context.log)(t.name+' · Corrupción progresiva: +2 marcas al final de cada turno.');
        return;
    }
  };
  const distHitLayer = delegate => function(f,t){
    if(f.element!=='distortion')return delegate(f,t);
    let p=distOwner(f.owner);
    if(!(0,context.alive)(p)||!(0,context.alive)(t))return;
    p.distBites=(p.distBites||0)+1;
    distAdd(p,t,1+Number(p.distBites<=distRank(p,'distInfect')))
  };
  const distFailLayer = delegate => function(p,x,y){
    let before=context.state.enemies.length,failed=delegate(p,x,y);
    if(failed&&distRank(p,'distPact')>(p.distPactUsed||0)){
      let e=context.state.enemies[before];
      if(e?.demon){
        context.state.enemies.splice(before,1);
        p.distPactUsed=(p.distPactUsed||0)+1;
        distSpawn(p,x,y,'pact',1,{hp:e.hp,dmg:e.dmg});
        (0,context.log)(p.name+' · Pacto demoníaco: el demonio obedece al Zahorí.');
      }
    }
    return failed
  };
  function cleanupDistortion(){
    if(context.state?.phase==='battle'){
      for(const t of context.state.enemies)if(!(0,context.alive)(t))distDeath(t);
      for(const f of context.state.fam)if(f.distExtra&&!(0,context.alive)(distOwner(f.owner)))f.hp=0;
      let nonFormer=context.state.enemies.some(e=>(0,context.alive)(e)&&!e.distFormer);
      if(!nonFormer&&context.state.party.some(context.alive))for(const e of context.state.enemies.filter(e=>e.distFormer)){
        let t=distOwner(e.distFormer);
        if(t?.distHostile===e.id)distRestoreFormer(t,e);
      }
    }
  }
  function restoreDistortionAfterResult(result){
    if(result&&context.state?.phase!=='battle')for(const e of context.state.enemies.filter(e=>e.distFormer)){
      let t=distOwner(e.distFormer);
      if(t?.distHostile===e.id)distRestoreFormer(t,e);
    }
  }
  function resetDistortionEncounter(){
    context.state.distSerial=0;
    for(const p of context.state.party){
      for(const k of ['distSources','distProgress','distPurge','distHostile','distBaseFV'])delete p[k];
      p.distortionMarks=0;
      p.distBlastUsed=false;
      p.distBites=0;
      p.distPactUsed=0;
    }
  }
  return {
    distRank,
    distOpposed,
    distOptionsLayer,
    distTalentLayer,
    distSpecsLayer,
    distOwner,
    distCount,
    distSource,
    distDamageCut,
    distMoveCut,
    distBoss,
    distOwn,
    distExtra,
    distDemons,
    distId,
    distSpawn,
    distClamp,
    distTransform,
    distAdd,
    distEnemyMoveLayer,
    distEnemyDmgLayer,
    distEnemyCastLayer,
    distProgress,
    distCanLayer,
    distValidLayer,
    distDescLayer,
    distDefLayer,
    distAdvancedLayer,
    distHitLayer,
    distDeath,
    distFailLayer,
    beginDistortionTurn,
    distAuto,
    endDistortionTurn,
    distRestoreFormer,
    cleanupDistortion,restoreDistortionAfterResult,
    resetDistortionEncounter
  };
}
