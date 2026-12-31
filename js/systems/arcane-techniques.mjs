import {acDrainForcePower, firmamentRange, rankedLevelBonus} from './arcane-rules.mjs';
import {withArcaneMastery} from './arcane-mastery-damage.mjs';
import { TACHION_CAPACITY, TACHION_CHARGE_THRESHOLD, AC_TACHION_GENERATOR_IDS } from '../data/classes/arcanista/abilities.mjs';
import { STONE_SKILL, ammoCount } from './ammunition.mjs';

export function createArcaneTechniques(context) {
  const TACHION_GENERATORS = new Set(AC_TACHION_GENERATOR_IDS);
  const ABYSS_DRAINS = new Set(['acDrain', 'acDrainForce', 'acDrainWill']);
  function clampTachions(p) {
    p.acTachions = Math.min(TACHION_CAPACITY, Math.max(0, Math.floor(p.acTachions || 0)));
    p.acOverload = Math.min(TACHION_CHARGE_THRESHOLD - 1, Math.max(0, Math.floor(p.acOverload || 0)));
    if (p.acTachions >= TACHION_CAPACITY) p.acOverload = 0;
  }
  function grantDirectTachion(p, amount = 1) {
    if (p.cls !== 'arcanista' || p.ecoBorrowing || context.ecoCtx?.p === p) return 0;
    clampTachions(p);
    if (p.acTachions >= TACHION_CAPACITY) return 0;
    const before = p.acTachions;
    p.acTachions = Math.min(TACHION_CAPACITY, p.acTachions + Math.max(0, Math.floor(amount)));
    if (p.acTachions >= TACHION_CAPACITY) p.acOverload = 0;
    return p.acTachions - before;
  }
  function generateTachion(p, key) {
    if (p.cls !== 'arcanista' || p.ecoBorrowing || context.ecoCtx?.p === p || !TACHION_GENERATORS.has(key)) return;
    clampTachions(p);
    if (p.acTachions >= TACHION_CAPACITY) return;
    const critical = !!p.acExecCrit && (0, context.hasTalent)(p, 'acConvergence');
    const hunger = ABYSS_DRAINS.has(key) && (0, context.hasTalent)(p, 'acAbyssHunger') && !p.acHungerUsed;
    if (hunger) p.acHungerUsed = true;
    let directGain = false;
    if (critical) {
      p.acTachions = Math.min(TACHION_CAPACITY, p.acTachions + 1);
      directGain = true;
    } else if (hunger) {
      if ((0, context.hasTalent)(p, 'acAbyssHunger2')) {
        p.acTachions = Math.min(TACHION_CAPACITY, p.acTachions + 1);
        directGain = true;
      } else {
        p.acOverload += 2;
      }
    } else {
      p.acOverload += 1;
    }
    if (!directGain) {
      while (p.acOverload >= TACHION_CHARGE_THRESHOLD && p.acTachions < TACHION_CAPACITY) {
        p.acOverload -= TACHION_CHARGE_THRESHOLD;
        p.acTachions++;
      }
    }
    if (p.acTachions >= TACHION_CAPACITY) p.acOverload = 0;
    else p.acOverload = Math.min(TACHION_CHARGE_THRESHOLD - 1, p.acOverload);
    (0, context.log)(p.name + ' acumula sobrecarga taquiónica · ' + p.acOverload + '/3 · Taquiones ' + p.acTachions + '/' + TACHION_CAPACITY + '.');
  }
  function acOmniHit(p,t){
    let c=(0,context.acAdjacent)(t).sort((a,b)=>(0,context.distance)(p,a)-(0,context.distance)(p,b))[0];
    if(!c)return;
    p.acTravel=(p.acTravel||0)+(0,context.distance)(p,c);
    p.x=c.x;
    p.y=c.y;
    (0,context.acHit)(p,t,p.level+3,{melee:true,rankBonus:false});
    context.acOmni.hits[t.id]=(context.acOmni.hits[t.id]||0)+1;
    context.acOmni.left--;
  }
  const advancedActionLayer = delegate => function(p,k,t,x,y,st){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k,t,x,y,st);
    let n=(0,context.acN)(p,k),q={x,y},r=(a)=>(0,context.acR)(p,a),hit=(b,o={})=>(0,context.acHit)(p,t,b,o),area=(c,rad,b,extra)=>{
      for(let e of context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,c)<=rad)){
        (0,context.acHit)(p,e,b,{rankBonus:false});
        if((0,context.alive)(e)&&extra)extra(e)
      }
    };
    p.acUsed??={};
    p.acCombat??={};
    p.acExecCrit=false;
    p.acTrackCrit=true;
    p.acUsed[k]=(0,context.acUse)(p,k)+1;
    p.acCombat[k]=(0,context.acOnce)(p,k)+1;
    if(context.AC_ULT.includes(k))p.ultUsed=true;
    switch(k){
      case'acDis':
      hit(4);
      if(r('acNova'))for(let e of context.state.enemies.filter(e=>e!==t&&(0,context.alive)(e)&&(0,context.distance)(e,t)<=1))(0,context.presenceHit)(p,e,p.level);
      break;
      case'acVoid':
      hit(4+(r('acDeep')?2+rankedLevelBonus(r('acDeep')-1,p.level):0),{
        forced:true,
        melee:false,
        weaponMelee:(0,context.hasTalent)(p,'acVoidEdge')&&(0,context.distance)(p,t)===1
      });
      break;
      case'acDrain':
      {
        let v=hit(2);
        (0,context.restore)(p,Math.min(v,(n+1+Math.min(2,r('acVoracious')))*(r('acVoracious')===3&&p.acLastCrit?2:1)));
        if(!(0,context.alive)(t))(0,context.acFV)(p,r('acConsume'));
        break;
      }
      case'acVolley':
      {
        let count=(0,context.acCount)(p),ast=(0,context.skill58)(p)+(0,context.destiny27)(p);
        for(let i=0;i<count;i++){
          // Lo que falte de la munición elegida se completa con piedras.
          const ammo=ammoCount(p,context.acAmmo)>0?context.acAmmo:STONE_SKILL;
          const b=(0,context.ammoDamage)(p,ammo,false)+2+Number(n>=2)+Number(n>=4)+(ammo===STONE_SKILL?r('acCarve'):0);
          (0,context.wildConsume)(p,ammo);
          if(!(0,context.alive)(t))continue;
          const impact=withArcaneMastery(context,p,k,Math.max(0,b+(0,context.battlePresence)(p)+(0,context.takeCry)(p)+(i===0?ast:0)-(0,context.distDamageCut)(p)));
          (0,context.damage)(t,impact.total,impact.defense);
          (0,context.acStore)(p,t,ammo,ammo===STONE_SKILL&&r('acCarve')===3);
        }
        break;
      }
      case'acExtract':
      case'acEmbed':
      {
        let list=k==='acExtract'&&r('acMass')?context.state.enemies.filter(e=>(0,context.alive)(e)&&(0,context.distance)(e,t)<=r('acMass')):[t];
        for(let e of list){
          let num=(0,context.acNum)(e,p);
          if(!num)continue;
          if(k==='acExtract')(0,context.acRecover)(p,e);else delete e.acEmbedded[p.id];
          const impact=withArcaneMastery(context,p,k,(0,context.skill58)(p,k)+(0,context.destiny27)(p)+num*(k==='acExtract'?n:n+2+Number(r('acPierce')>0)),k==='acEmbed'&&r('acPierce')>=2?Math.floor((e.armor||0)*(r('acPierce')===3?1:0.5)):0);
          (0,context.presenceHit)(p,e,impact.total,impact.defense);
        }
        break;
      }
      case'acPush':
      case'acCollision':
      {
        hit(k==='acPush'?2:5+n-1);
        if((0,context.alive)(t)){
          let dir=k==='acPush'?(0,context.acToward)(p,t):context.acDirection;
          (0,context.acShift)(p,t,...dir,(k==='acPush'?2:3)+Math.min(2,r('acForce')),k==='acPush'?2:3+n-1)
        }
        break;
      }
      case'acPull':
      {
        let m=(0,context.acShift)(p,t,...(0,context.acToward)(t,p),n+2);
        if(r('acViolent')&&m){
          const impact=withArcaneMastery(context,p,k,m+(0,context.destiny27)(p)+(r('acViolent')===2&&(0,context.distance)(t,p)===1?p.level:0));
          (0,context.presenceHit)(p,t,impact.total,impact.defense);
        }
        break;
      }
      case'acTeleport':
      {
        let a=(0,context.acTarget)(p);
        if(a===p){
          p.acTravel=(p.acTravel||0)+(0,context.distance)(p,q);
          if(r('acAmbush')&&!p.talTurn.acAmbush){
            p.acAmbush=true;
            p.talTurn.acAmbush=true
          }
        }
        a.x=x;
        a.y=y;
        break;
      }
      case'acSlow':
      (0,context.slow27)(p,t);
      break;
      case'acHaste':
      if(t===p){
        p.actions+=2;
        p.acHasteMove=r('acDilation')
      }else t.acHaste={actions:2,move:r('acDilation')};
      break;
      case'acZone':
      (context.state.acZones??=[]).push({x,y,owner:p.id,radius:r('acExtreme')?2:1,rangeCut:Number(r('acExtreme')===2),expires:context.state.round+2});
      break;
      case'acSheep':
      t.acSheep=2;
      break;
      case'acClone':
      {
        let cap=1+Number(r('acMirage')>0),copies=(0,context.acCopies)(p);
        while(copies.length>=cap)copies.shift().hp=0;
        (0,context.acSpawnCopies)(p,x,y,Math.min(cap-copies.length,r('acMirage')===2?2:1));
        break;
      }
      case'acGravity':
      hit(3,{melee:true});
      if((0,context.alive)(t))t.acGravity={damage:n,still:r('acPressure')*p.level,x:t.x,y:t.y};
      break;
      case'acSwap':
      {
        hit(n+1,{melee:true});
        if((0,context.alive)(t)&&!(0,context.evAnchor)(t)){
          let a=p.x,b=p.y;
          p.x=t.x;
          p.y=t.y;
          (0,context.enemyTravel)(t,{x:a,y:b});
          p.acTravel=(p.acTravel||0)+1;
        }
        break;
      }
      case'acCollapse':
      hit(6+n-1+Math.min(5+n,p.acTravel||0)+rankedLevelBonus(r('acDevastate'),p.level),{melee:true});
      if(p.acLastCrit&&r('acDevastate')===3)(0,context.acFV)(p,1);
      break;
      case'acHug':
      hit(3+(r('acHunger')&&t.hp<t.max/2?p.level:0),{melee:true});
      if(!(0,context.alive)(t)){
        (0,context.acFV)(p,1);
        if(r('acHunger')===2)(0,context.restore)(p,p.level)
      }
      break;
      case'acTouch':
      hit(3,{melee:true});
      if(p.acLastCrit){
        (0,context.acFV)(p,1);
        (0,context.restore)(p,n+1)
      }
      break;
      case'acVamp':
      p.acVamp={turns:2,rate:Math.min(1,.4+.1*n)};
      break;
      case'acStar':
      area(q,1,n+2);
      break;
      case'acSing':
      case'acHole':
      {
        let hole=k==='acHole';
        area(q,hole?3:2,hole?2*p.level:3+n,e=>{
          let dir=(0,context.acToward)(e,q);
          if(dir.some(Boolean))(0,context.acShift)(p,e,...dir,hole?3:r('acHorizon')?2:1);
          if((hole||r('acHorizon')===2)&&(0,context.distance)(e,q)<=1)e.root=Math.max(e.root||0,1)
        });
        break;
      }
      case'acChrono':
      for(let e of context.state.enemies.filter(context.alive))e.stun=Math.max(e.stun||0,1);
      break;
      case'acHyper':
      {
        let [dx,dy]=(0,context.acToward)(p,q);
        for(let i=1;i<=(p.acCastRange??(0,context.acVisionRange)(p,9));i++){
          let e=(0,context.at)(p.x+dx*i,p.y+dy*i);
          if((0,context.alive)(e)&&(0,context.normEnemy)(e))(0,context.acHit)(p,e,8+2*p.level,{rankBonus:false})
        }
        break;
      }
      case'acWish':
      t.acErased=true;
      t.evCorpseUsed=true;
      t.hp=0;
      (0,context.log)(t.name+' desaparece de la existencia.');
      break;
      case'acOmni':
      context.acOmni={owner:p.id,left:5,hits:{}};
      acOmniHit(p,t);
      break;
      case'acUbi':
      (0,context.acSpawnCopies)(p,x,y,5,true);
      break;
      case'acSleep':
      t.acSleepActions=Math.max(t.acSleepActions||0,2);
      (0,context.log)(t.name+' · Dormir: pierde 2 acciones en su próximo turno.');
      break;
      case'acPhotonGeyser':
      hit(7);
      break;
      case'acTransfusion':
      (0,context.restore)(p,n+2+(0,context.skill58)(p,k));
      (0,context.acFV)(p,1+Math.floor(n/2));
      (0,context.log)(p.name+' · Transfusión de taquiones.');
      break;
      case'acStrangle':
      hit(5);
      if((0,context.alive)(t))(0,context.earthControl)(t,'stun',1);
      break;
      case'acDrainForce':
      {
        hit(4);
        if ((0,context.alive)(t)) {
          const bonus=acDrainForcePower(p,n,context.effectiveAttr);
          // Only one stolen power effect per caster; refreshing cannot stack it.
          for (const e of context.state.enemies) {
            if (e.acForceDebuff?.owner===p.id) delete e.acForceDebuff;
          }
          p.acForceBuff={bonus,turns:2};
          t.acForceDebuff={penalty:bonus,turns:1,owner:p.id};
        }
      }
      break;
      case'acDrainWill':
      hit(3);
      if((t.fv||0)>0){
        t.fv=Math.max(0,t.fv-1);
        (0,context.acFV)(p,1);
        (0,context.log)(p.name+' transfiere 1 FV de '+t.name+'.');
      }
      break;
      case'acAbyssDevour':
      {
        const v=hit(5);
        (0,context.restore)(p,Math.min(v,n+3));
        const gained=grantDirectTachion(p,1);
        if(gained)(0,context.log)(p.name+' · Devoración abisal genera 1 taquión ('+p.acTachions+'/'+TACHION_CAPACITY+').');
        break;
      }
      case'acDrainSoul':
      {
        const v=hit(6);
        (0,context.restore)(p,Math.min(v,n+3));
        if((t.fv||0)>0){
          t.fv=Math.max(0,t.fv-1);
          (0,context.acFV)(p,1);
        }
        break;
      }
      case'acSingularCut':
      hit(7,{forced:true,melee:true});
      break;
      case'acGravityPull':
      hit(4);
      if((0,context.alive)(t))(0,context.acShift)(p,t,...(0,context.acToward)(t,p),n+3);
      break;
      case'acPetrify':
      t.acPetrified=true;
      t.evCorpseUsed=true;
      t.hp=0;
      (0,context.log)(t.name+' queda petrificado.');
      break;
      case'acTimeRewind':
      {
        const prev=t.acPrevState;
        if(prev){
          const st=(0,context.getStats)(t);
          t.hp=Math.min(st.hp,Math.max(1,prev.hp));
          t.fv=Math.min(st.fv,Math.max(0,prev.fv));
          if(prev.x>=0&&prev.x<10&&prev.y>=0&&prev.y<10){
            if((prev.x===t.x&&prev.y===t.y)||(0,context.free)(prev.x,prev.y)){
              t.x=prev.x;
              t.y=prev.y;
            }else{
              const adjacent=(0,context.acAdjacent)(prev)
                .filter(c=>c.x>=0&&c.x<10&&c.y>=0&&c.y<10)
                .sort((a,b)=>
                  (0,context.distance)(t,a)-(0,context.distance)(t,b)
                  ||a.x-b.x||a.y-b.y
                );
              if(adjacent.length){
                t.x=adjacent[0].x;
                t.y=adjacent[0].y;
              }
            }
          }
          (0,context.log)(p.name+' · Retroceso temporal sobre '+t.name+'.');
        }
        break;
      }
    }
    generateTachion(p, k);
    delete p.acExecCrit;
    delete p.acTrackCrit;
  };
  const actionLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected,t=(0,context.at)(x,y);
    if(context.acOmni?.owner===p.id&&k==='acOmniNext'){
      if(!(0,context.alive)(t)||!(0,context.normEnemy)(t)||(0,context.distance)(p,t)>(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2+firmamentRange((0,context.acR)(p,'acSky')))||(context.acOmni.hits[t.id]||0)>=2||!(0,context.acAdjacent)(t).length)return;
      p.casting='acOmni';
      let old=context.normContext;
      context.normContext=p;
      try{
        acOmniHit(p,t)
      }finally{
        context.normContext=old;
        p.casting=null
      }
      if(!context.acOmni.left||(0,context.check)()){
        context.acOmni=null;
        context.selected='move'
      }
      (0,context.save)();
      (0,context.render)();
      return
    }
    if(k==='acUbiSwap'){
      if(!t?.acUbi||t.owner!==p.id||p.acUsed?.ubiSwap)return;
      let a=p.x,b=p.y;
      p.x=t.x;
      p.y=t.y;
      t.x=a;
      t.y=b;
      (p.acUsed??={}).ubiSwap=1;
      context.selected='move';
      (0,context.save)();
      (0,context.render)();
      return
    }
    if(!(0,context.valid)(p,k,x,y))return delegate(x,y);
    if(p.cls==='arcanista'&&k==='move')p.acTravel=(p.acTravel||0)+((0,context.reachable)(p,(0,context.getStats)(p).move).find(c=>c.x===x&&c.y===y)?.d||(0,context.distance)(p,{x,y}));
    if(p.cls==='arcanista'&&context.AC_AMMO.includes(k)){
      let before=t.hp;
      let result=delegate(x,y);
      if(t.hp<before)(0,context.acStore)(p,t,k);
      (0,context.save)();
      (0,context.render)();
      return result
    }
    let result=delegate(x,y);
    if(context.acOmni?.left&&context.state.phase==='battle'){
      context.selected='acOmniNext';
      (0,context.render)()
    }else if(context.acOmni){
      context.acOmni=null;
    }
    return result
  };
  return {
    acOmniHit,
    advancedActionLayer,
    actionLayer
  };
}
