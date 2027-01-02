import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
import { isCrownRat } from './rat-summons.mjs';
// Reglas de Barión: familiares, dragón y mantenimiento.
export function createBaryonFamiliars(context) {
  function familiarDestination(f,targets){
    const gap=c=>Math.min(...targets.map(e=>Math.max(0,(0,context.distance)(c,e)-f.range)));
    if(f.element==='air'){
      let cells=Array.from({length:100},(_,i)=>({x:i%10,y:Math.floor(i/10)})).filter(c=>(0,context.free)(c.x,c.y)&&(0,context.distance)(f,c)<=f.move);
      return cells.sort((a,b)=>gap(a)-gap(b)||(0,context.distance)(f,a)-(0,context.distance)(f,b))[0];
    }
   // Busca una ruta completa hacia una casilla de ataque, incluso rodeando obstáculos.
    let q=[{x:f.x,y:f.y,path:[]}],seen=new Set([f.x+','+f.y]),best=q[0];
    while(q.length){
      let c=q.shift();
      if(gap(c)<gap(best))best=c;
      if(gap(c)===0){
        best=c;
        break;
      }
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        let x=c.x+dx,y=c.y+dy,key=x+','+y;
        if((dx||dy)&&!seen.has(key)&&(0,context.free)(x,y)){
          seen.add(key);
          q.push({x,y,path:[...c.path,{x,y}]});
        }
      }
    }
    return best.path[Math.min(f.move,best.path.length)-1];
  }
  function autoFamiliar(p){
    const f=(0,context.familiarOf)(p);
    if(!(0,context.alive)(p)||!f||f.acted)return;
    let targets=context.state.enemies.filter(context.alive);
    if(!targets.length)return;
    const nearest=()=>targets.filter(context.alive).sort((a,b)=>(0,context.distance)(f,a)-(0,context.distance)(f,b)||a.hp-b.hp||a.id.localeCompare(b.id))[0];
    let t=nearest();
    if(!t)return;
    if(!f.moved&&(0,context.distance)(f,t)>f.range){
      let c=(0,context.familiarDestination)(f,targets);
      if(c){
        f.airTravel=(0,context.distance)(f,c);
        f.x=c.x;
        f.y=c.y;
        f.moved=true;
        (0,context.log)(f.name+' se acerca a los enemigos.')
      }
    }
    t=nearest();
    if(!t||(0,context.distance)(f,t)>f.range)return;
    f.acted=true;
    if(f.element==='air'){
      let near=(0,context.airTargets)(t,2),r=(0,context.airRank)(p,'hawkDive'),dive=r&&(f.airTravel||0)>=2;
      (0,context.airDamage)(p,t,f.dmg+(dive?p.level:0),f.name);
      for(const e of near)if((0,context.alive)(e))(0,context.airDamage)(p,e,1,f.name+' · Corte');
      if(dive&&r===2)for(const e of (0,context.airTargets)(t,99))(0,context.airDamage)(p,e,1,f.name+' · Picado');
    }
   else{
      let d=(0,context.damage)(t,f.dmg);
      if(d>0)(0,context.familiarOnHit)(f,t);
      (0,context.log)(f.name+' ataca a '+t.name+' por '+d+'.');
    }
  }
  function endFamiliarTurn(next){
    if(context.state?.phase!=='battle'||(0,context.current)()?.windPending)return;
    (0,context.autoFamiliar)((0,context.current)());
    if((0,context.check)()){
      (0,context.save)();
      (0,context.render)();
      return
    }
    return next()
  }
  function conjMaintenanceUnits(p,game=context.state){
    if(!p||p.cls!=='conjurador'||!game)return [];
   // Preserve the main familiar before heads; stable array order preserves oldest heads.
    return (game.fam||[]).filter(f=>f.owner===p.id&&!f.herbal&&!f.spider&&!isCrownRat(f)&&(0,context.alive)(f)).sort((a,b)=>Number(!!(a.hydraHead||a.distExtra))-Number(!!(b.hydraHead||b.distExtra)));
  }
  function maintainConjurations(p,game=context.state){
    if(!(0,context.alive)(p)||p.cls!=='conjurador'||game?.phase!=='battle')return 0;
    const units=conjMaintenanceUnits(p,game),capacity=Math.max(0,Math.floor(p.fv||0));
    const lost=units.slice(capacity);
    for(const f of lost){
      f.hp=0;
      (0,context.log)(f.name+' de '+p.name+' desaparece por falta de Voluntad para mantener la invocación.');
    }
    if(lost.some(f=>f.id===p.headChosen))p.headChosen=null;
    return lost.length;
  }
  function stormMain(p,game=context.state){
    return (game?.fam||[]).filter(f=>f.owner===p.id&&f.manual&&!f.herbal&&!f.hydraHead&&!f.spider&&!f.distExtra&&!f.dragon&&(0,context.alive)(f))
  }
  function stormDragon(p,game=context.state){
    return (game?.fam||[]).find(f=>f.owner===p.id&&f.dragon&&(0,context.alive)(f))
  }
  function stormPets(p){
    return [...(0,context.stormMain)(p),...([stormDragon(p)].filter(Boolean))]
  }
  function stormSelectedPet(p){
    const a=stormPets(p);
    return a.find(f=>f.id===p.familiarChosen)||a[0]
  }
  function petElements(f){
    return f?.dragon?(f.elements||[]):f?.element?[f.element]:[]
  }
  function petHas(f,k){
    return petElements(f).includes(k)
  }
  function petTalOwner(p,f){
    return f.dragon&&!(0,context.stormRank)(p,'stormInheritance')?{...p,talents:p.talents.filter(k=>Object.hasOwn(context.CJ_SPEC,k))}:p
  }
  function petActions(p,f){
    return petHas(f,'water')?2+(0,context.waterRank)(petTalOwner(p,f),'waterMulti'):1
  }
  function petRemaining(p,f){
    return Math.max(0,petActions(p,f)-(f.petHits??(f.acted?petActions(p,f):0)))
  }
  function petReset(p,f){
    f.petHits=0;
    f.acted=false;
    f.moved=false;
    f.airTravel=0;
    if(petHas(f,'earth'))f.taunt=1;
  }
  function petSpend(p,f){
    f.petHits=(f.petHits??(f.acted?petActions(p,f):0))+1;
    f.acted=petRemaining(p,f)<=0;
  }
  function petCanMove(p,f){
    return !!f&&petRemaining(p,f)>0&&!(f.petHits||f.acted)&&!f.moved
  }
  function stormSpawn(p,k,x,y){
    const dragon=k==='invokedragon',e=k.slice(9),v=context.CJ_SPEC[e],elements=dragon?(0,context.specs)(p):[e],bonus=dragon?(0,context.conjMastery)(p):Math.max(0,(0,context.rank)(p,'summon')-1)+(0,context.conjMastery)(p);
    let hp=(dragon?3:v.hp)+bonus,dmg=(dragon?1:v.dmg)+bonus;
    let q=dragon&&!(0,context.stormRank)(p,'stormInheritance')?{...p,talents:p.talents.filter(k=>Object.hasOwn(context.CJ_SPEC,k))}:p;
    if(elements.includes('earth')&&(0,context.earthRank)(q,'earthGuardian'))hp+=p.level;
    if(elements.includes('wild')&&(0,context.wildRank)(q,'wildShell'))hp+=2;
    if(elements.includes('distortion')&&(0,context.distRank)(q,'distSuperior')){
      hp+=p.level;
      dmg+=Number((0,context.distRank)(q,'distSuperior')===2)
    }
    if(dragon&&(0,context.stormRank)(p,'stormDominion')){
      hp+=p.level;
      if((0,context.stormRank)(p,'stormDominion')===2)dmg+=Math.floor(p.level/2)
    }
    const f={id:(0,context.distId)('fpet'+p.id+'_'),owner:p.id,name:dragon?'Dragón de '+elements.map(e=>context.CJ_SPEC[e].name).join(' / '):v.familiar,element:dragon?'dragon':e,elements,dragon,icon:dragon?'🐲':v.icon,x,y,hp,max:hp,dmg,move:elements.includes('air')?3:dragon?2:v.move,range:elements.includes('fire')?2:1,armor:Number(elements.includes('earth')),taunt:Number(elements.includes('earth')),manual:true,moved:false,acted:false,petHits:0};
    context.state.fam.push(f);
    p.familiarChosen=f.id;
    (0,context.log)(p.name+' invoca a '+f.name+'.');
    return f;
  }
  function petResonance(p,f,t){
    let r=(0,context.stormRank)(p,'stormResonance');
    if(!r)return 0;
    let all=(p.talTurn??={}).stormResonance??={},v=all[t.id]??={dragon:false,other:false,done:false};
    let extra=!v.done&&(f.dragon?v.other:v.dragon);
    v[f.dragon?'dragon':'other']=true;
    if(extra){
      v.done=true;
      return r===2?p.level:2
    }
    return 0
  }
  function petAttack(p,f,t){
    if(!(0,context.alive)(t)||!petRemaining(p,f))return;
    context.onFamiliarAttack(context.state,f,'Ataque del familiar');
    let q=petTalOwner(p,f),air=petHas(f,'air'),r=air?(0,context.airRank)(q,'hawkDive'):0,dive=r&&(f.airTravel||0)>=2,near=air?(0,context.airTargets)(t,2):[],extra=petResonance(p,f,t);
    petSpend(p,f);
    let v=(0,context.damage)(t,f.dmg+(dive?p.level:0)+extra);
    (0,context.log)(f.name+' inflige '+v+' daño a '+t.name+(extra?' · Resonancia elemental':'')+'.');
    if(v>0&&(0,context.alive)(t))(0,context.familiarOnHit)(f,t);
    for(const e of near)if((0,context.alive)(e))(0,context.damage)(e,1);
    if(dive&&r===2)for(const e of (0,context.airTargets)(t,99))(0,context.damage)(e,1)
  }
  const oldDef094Layer = delegate => function(p,k){
    const v=delegate(p,k);
    if(!v||p.cls!=='conjurador'||!k.startsWith('familiar_'))return v;
    const f=context.CJ_SPEC[k.slice(9)];
    if(!f)return v;
    const bonus=Math.max(0,(0,context.rank)(p,k)-1)+(0,context.conjMastery)(p),guard=k==='familiar_earth'&&(0,context.earthRank)(p,'earthGuardian')?p.level:0;
    return [v[0],v[1],v[2],2,context.CJ_FAMILIAR_PASSIVE[k.slice(9)]+' · '+(f.hp+bonus+guard)+' PS · '+(f.dmg+bonus)+' daño. Sin FV suficiente puede invocar un demonio hostil. Al inicio de cada turno necesita 1 FV disponible para mantenerse.'];
  };
  const stormAvailLayer = delegate => function(p){
    let a=delegate(p);
    if(p.cls==='conjurador'&&(0,context.hasTalent)(p,'tempestSpec')&&p.level>=ULTIMATE_LEVEL&&(0,context.specs)(p).length===3)a.push('invokedragon');
    return a
  };
  const stormUseLayer = delegate => function(p,k){
    if(k.startsWith('familiar_')){
      let e=k.slice(9);
      return (0,context.personalUsable)(p)&&p.actions>0&&p.cls==='conjurador'&&!(0,context.normBlocked)(p,k)&&(0,context.rank)(p,'summon')>0&&(0,context.specs)(p).includes(e)&&(0,context.stormMain)(p).length<1+(0,context.stormRank)(p,'multiBond')&&!(0,context.stormMain)(p).some(f=>f.element===e)
    }
    if(k==='invokedragon')return (0,context.personalUsable)(p)&&p.actions>0&&p.cls==='conjurador'&&(0,context.hasTalent)(p,'tempestSpec')&&p.level>=ULTIMATE_LEVEL&&(0,context.specs)(p).length===3&&!(0,context.normBlocked)(p,k)&&!stormDragon(p)&&(p.dragonUsed||0)<1+Number((0,context.stormRank)(p,'stormRebirth')>0);
    if(k==='famMove'||k==='famHit'){
      let f=stormSelectedPet(p);
      return (0,context.personalUsable)(p)&&!!f&&(k==='famMove'?petCanMove(p,f):petRemaining(p,f)>0)
    }
    if(k==='dragonbreath'){
      let f=stormSelectedPet(p);
      return (0,context.personalUsable)(p)&&!!f?.dragon&&petRemaining(p,f)>0&&(0,context.stormRank)(p,'stormBreath')>(p.dragonBreaths||0)&&!(0,context.normBlocked)(p,k)&&p.fv>=(0,context.stormBreathCost)(p)
    }
    return delegate(p,k)
  };
  const stormDestinationLayer = delegate => function(f,targets){
    if(petHas(f,'air')&&f.element!=='air'){
      let copy={...f,element:'air'};
      return delegate(copy,targets)
    }
    return delegate(f,targets)
  };
  const stormBearReductionLayer = delegate => function(f){
    if(!f?.dragon)return delegate(f);
    let p=petTalOwner(context.state.party.find(p=>p.id===f.owner),f);
    return (petHas(f,'earth')?(f.earthGuard||0)+Number((0,context.earthRank)(p,'earthGuardian')===2):0)+Number(petHas(f,'wild')&&(0,context.wildRank)(p,'wildShell')===2)
  };
  const earthBearLayer = function(p){
    return (0,context.stormMain)(p).find(f=>f.element==='earth')|| (petHas(stormDragon(p),'earth')&&(0,context.stormRank)(p,'stormInheritance')?stormDragon(p):null)
  };
  const stormLastStandLayer = delegate => function(t){
    if(!t?.dragon)return delegate(t);
    if(!petHas(t,'earth')||t.hp>0)return;
    let p=context.state.party.find(p=>p.id===t.owner);
    if((0,context.alive)(p)&&(0,context.stormRank)(p,'stormInheritance')&&(0,context.earthRank)(p,'earthLast')&&!p.earthLastUsed){
      p.earthLastUsed=true;
      t.hp=1;
      (0,context.log)(t.name+' · Última resistencia.')
    }
  };
  const stormRetaliateLayer = delegate => function(t,v){
    if(t?.dragon&&petHas(t,'earth')&&(0,context.stormRank)(context.state.party.find(p=>p.id===t.owner),'stormInheritance'))return delegate({...t,element:'earth'},v);
    return delegate(t,v)
  };
  const stormSpinesLayer = delegate => function(e,f,v){
    if(!f?.dragon)return delegate(e,f,v);
    if(v<=0||!petHas(f,'wild')||!(0,context.alive)(e))return;
    let p=context.state.party.find(p=>p.id===f.owner),r=(0,context.wildRank)(petTalOwner(p,f),'wildSpines');
    let d=(0,context.damage)(e,1+Number(r>0));
    (0,context.log)(e.name+' recibe '+d+' daño de las espinas del dragón.');
    if(r===2)(0,context.wildPoisonAdd)(p,e)
  };
  const stormOldHitLayer = delegate => function(f,t){
    if(f.element==='water')return;
    if(!f.dragon)return delegate(f,t);
    let p=context.state.party.find(p=>p.id===f.owner),q=petTalOwner(p,f);
    if(!(0,context.alive)(p))return;
    if(petHas(f,'electric')&&!t.dodged)(0,context.chainLightning)(f,t,f.dmg,1,f.name);
    if(!(0,context.alive)(t))return;
    if(petHas(f,'frost'))(0,context.frostChillApply)(t,1);
    if(petHas(f,'fire'))(0,context.putFireBurn)(t,'phoenixBurn',f.id,1,1);
    if(petHas(f,'earth'))t.earthTaunt=p.id;
    if(petHas(f,'normality')){
      (0,context.normSet)(t,'normWeak',p,1);
      let r=(0,context.normRank)(q,'normFangs');
      if(r){
        let a=(0,context.normEffectOptions)(t,false)[0];
        if(a)a.clear();
        if(r===2&&(0,context.normSummon)(t))(0,context.damage)(t,p.level)
      }
      if((0,context.normRank)(q,'normBite')&&p.normBiteReady&&!p.normBiteUsed&&(0,context.alive)(t)){
        p.normBiteReady=false;
        p.normBiteUsed=true;
        (0,context.normSet)(t,'normNull',p,1)
      }
    }
    if(petHas(f,'distortion')&&(0,context.alive)(t)){
      f.distBites=(f.distBites||0)+1;
      (0,context.distAdd)(p,t,1+Number(f.distBites<=(0,context.distRank)(q,'distInfect')))
    }
  };
  const autoFamiliarLayer = function(p){
    if(!(0,context.alive)(p))return;
    for(const f of stormPets(p)){
      if(!(0,context.alive)(f)||!petRemaining(p,f))continue;
      let targets=context.state.enemies.filter(context.alive);
      if(!targets.length)break;
      let near=()=>context.state.enemies.filter(context.alive).sort((a,b)=>(0,context.distance)(f,a)-(0,context.distance)(f,b)||a.hp-b.hp||a.id.localeCompare(b.id))[0],t=near();
      if(petCanMove(p,f)&&(0,context.distance)(f,t)>f.range){
        let c=(0,context.familiarDestination)(f,targets);
        if(c){
          f.airTravel=(0,context.distance)(f,c);
          f.x=c.x;
          f.y=c.y;
          f.moved=true;
          (0,context.log)(f.name+' se acerca a los enemigos.')
        }
      }
      while(petRemaining(p,f)>0&&(0,context.alive)(f)&&(t=near())&&(0,context.distance)(f,t)<=f.range)petAttack(p,f,t)
    }
  };
  const stormTargetLayer = delegate => function(e,targets){
    const r=(0,context.enemyRange)(e),cells=e.root?[]:(0,context.reachable)(e,(0,context.enemyMove)(e)),reach=t=>(0,context.distance)(e,t)<=r||cells.some(a=>(0,context.distance)(a,t)<=r),forced=targets.find(t=>t.id===e.earthTaunt);
    let guards=targets.filter(t=>t.manual&&petHas(t,'earth')&&reach(t));
    if(forced){
      let own=guards.find(t=>t.owner===forced.id);
      if(own)return own;
      if(reach(forced))return forced;
    }
    return guards[0]||delegate(e,targets)
  };
  const stormMaintainLayer = delegate => function(p,game=context.state){
    if(!(0,context.alive)(p)||p.cls!=='conjurador'||game?.phase!=='battle')return 0;
    let units=conjMaintenanceUnits(p,game),capacity=Math.max(0,Math.floor(p.fv||0)),lost=0;
    for(const f of units.slice(capacity)){
      if(f.dragon&&(0,context.stormRank)(p,'stormAncestral')&&!p.dragonGrace){
        p.dragonGrace=true;
        (0,context.log)(f.name+' · Vínculo ancestral: resiste hasta el próximo turno.');
        continue;
      }
      f.hp=0;
      lost++;
      (0,context.log)(f.name+' desaparece por falta de Voluntad.');
      if(f.id===p.headChosen)p.headChosen=null;
    }
    return lost
  };
  return {
    familiarDestination,
    autoFamiliar,
    endFamiliarTurn,
    oldDef094Layer,
    conjMaintenanceUnits,
    maintainConjurations,
    stormMain,
    stormDragon,
    stormPets,
    stormSelectedPet,
    petElements,
    petHas,
    petTalOwner,
    petActions,
    petRemaining,
    petReset,
    petSpend,
    petCanMove,
    stormSpawn,
    stormAvailLayer,
    stormUseLayer,
    stormDestinationLayer,
    stormBearReductionLayer,
    earthBearLayer,
    stormLastStandLayer,
    stormRetaliateLayer,
    stormSpinesLayer,
    stormOldHitLayer,
    petResonance,
    petAttack,
    autoFamiliarLayer,
    stormTargetLayer,
    stormMaintainLayer
  };
}
