import {weaponEffect} from './equipment-combat.mjs';
import {findReachable,findZoneReach,findAttachedRoutes} from './combat-geometry.mjs';
import {chooseBaseEnemyTarget} from './enemy-ai.mjs';

// Common queries and class-independent adapters. Read the current session on invocation.
export function createCommonQueryLayers(context){
  function reachable(p,max){
    const {havens31,zoneReach31,free}=context;
    return findReachable({havens31,zoneReach31,free},p,max);
  }

  function availableSkills(p){
    const {skillPool,rank,specs}=context;
    const learned=skillPool(p).filter(k=>rank(p,k)>0);
    return p.cls==='conjurador'&&rank(p,'summon')
      ? learned.filter(k=>k!=='summon').concat(specs(p).map(k=>'familiar_'+k))
      : learned;
  }

  // Range rules support fixed distance, movement multipliers and per-rank gains.
  function abilityRange(p,k,n=context.rank(p,k)||1){
    const {getStats,WEAP,RANGE_RULES,S,talRank}=context;
    const mov=getStats(p).move;
    if(k==='move'&&p.cls==='aruspice'&&p.radDeerMove)return mov+2*Math.max(0,talRank(p,'deer')-1);
    if(k==='hit')return p.tiger||p.bear||WEAP[p.weapon][2]===1?1:mov+1;
    const key=k==='echo'?(p.echo&&RANGE_RULES[p.echo]?p.echo:'laser'):k;
    const rule=RANGE_RULES[key]||{fixed:S[key]?.[2]||0};
    const level=k==='echo'?1:Math.max(1,n);
    return Math.max(0,Math.floor((rule.fixed??((rule.move||0)*mov+(rule.bonus||0)))+
      (rule.perRank||0)*(level-1)+(k==='spiral'&&talRank(p,'blazing')>=2?1:0)));
  }

  function rangePreview(p,k){
    const {barbarianSkills,skillDef,rank,abilityRange,canRank}=context;
    if(barbarianSkills.includes(k)){
      if(['sniper','focusShot','heavyShot','headhunter','maneuver'].includes(k))return ' · Alcance del arma';
      if(['adrenaline','guardAura','bladeStorm','stampede','baHymn','cry','prepare','baFury'].includes(k))return '';
      return ' · Alcance '+skillDef(p,k)[2];
    }
    if(k==='corona')return ' · Área: movimiento +3';
    if(k==='bloodcorrupt')return ' · Todo el tablero';
    const n=rank(p,k)||1,a=abilityRange(p,k,n);
    if(!a)return ' · Sobre ti mismo';
    const b=abilityRange(p,k,n+1);
    return ' · Alcance '+a+(rank(p,k)&&canRank(p,k)&&b!==a?' (Nv. '+(n+1)+': '+b+')':'');
  }

  function chooseEnemyTarget(e,targets){
    const {enemyRange,enemyMove,reachable,distance}=context;
    return chooseBaseEnemyTarget(e,targets,{enemyRange,enemyMove,reachable,distance});
  }

  function pendingReserved(p){
    const {alive,canUseSkill,headsOf,state,distance,headRange,rank,quickFree,valid}=context;
    if(!alive(p))return false;
    if(!p.headActed&&canUseSkill(p,'headHit')&&
      headsOf(p).some(f=>state.enemies.some(e=>alive(e)&&distance(f,e)<=headRange(p))))return true;
    return ['arrival','waterArmHit','waterArmLash'].some(k=>
      (k!=='arrival'||rank(p,'arrival')&&quickFree(p,k))&&canUseSkill(p,k)&&
      state.enemies.some(e=>alive(e)&&valid(p,k,e.x,e.y)));
  }

  function enemyRange(e){
    return Math.max(1,(e.range||1)-(e.airDaze||0));
  }

  function enemyMove(e){
    if(e.kind63==='head'||e.plant61||e.stationary62)return 0;
    const n=Math.max(0,Math.max(1,(e.mobility50||2)+(e.speed62||0)+
      (e.rad61?.skills.includes('deer')?2:0)+
      (e.rad61?.form==='tiger'?3:e.rad61?.form==='wolf'?4:0)-(e.airDaze||0))-Number(!!e.spFearMove));
    return n&&e.heavy44?Math.max(1,n-e.heavy44.slow):n;
  }

  function zoneReach31(p,max){
    const {zone31,free}=context;
    return findZoneReach({zone31,free},p,max);
  }

  function routes38(p,max,other,drag){
    const {free,distance}=context;
    return findAttachedRoutes({free,distance},p,max,other,drag);
  }

  const equipmentRange=delegate=>function(p,k,n=context.rank(p,k)||1){
    const {weaponFamily}=context;
    let r=delegate(p,k,n);
    if(k==='hit'&&!p.tiger&&!p.bear&&!p.wolf){
      if(weaponFamily(p.weapon)===7)r+=1;
      if(weaponFamily(p.weapon)===8)r+=2;
      if(weaponFamily(p.weapon)===10)r+=1;
    }
    if(weaponEffect(p,'spear')&&!p.tiger&&!p.bear&&!p.wolf&&
        (k==='hit'||(r===1&&context.contactSkill(k)&&!context.isArea58(p,k))))r+=1;
    return r;
  };

  const leadershipReserved=delegate=>function(p){
    const {alive,physicalFor,canUseSkill,freeEchoRest,evBonus,reachable,skillDef,valid,THROW_SKILLS,state}=context;
    if(alive(p)){
      if(['radPrayer','radTransfusion'].some(k=>evBonus(p,k)&&valid(p,k,p.x,p.y)))return true;
      if(freeEchoRest(p)&&canUseSkill(p,'rest'))return true;
      if(evBonus(p,'move')&&reachable(p,skillDef(p,'move')[2]).some(a=>valid(p,'move',a.x,a.y)))return true;
      if(['hit','throwConj',...Object.keys(THROW_SKILLS)].some(k=>
        evBonus(p,k)&&state.enemies.some(e=>alive(e)&&valid(p,k,e.x,e.y))))return true;
    }
    return delegate(p);
  };

  const spectralTarget=delegate=>function(e,targets){
    const {challenged,hidden29,state,alive,maskOwner29,evImmobile,reachable,enemyMove,enemyRange,distance}=context;
    const forced=challenged(e);
    if(forced&&!hidden29(e,forced))return forced.burrow?null:forced;
    const eligible=targets.filter(t=>!t.burrow&&!hidden29(e,t));
    const decoys=state.enemies.filter(t=>t!==e&&alive(t)&&!t.burrow&&maskOwner29(t));
    if(decoys.length){
      const cells=e.root||evImmobile(e)?[]:reachable(e,enemyMove(e)),r=enemyRange(e);
      const reach=t=>distance(e,t)<=r||cells.some(c=>distance(c,t)<=r);
      decoys.sort((a,b)=>distance(e,a)-distance(e,b));
      const choice=decoys.find(reach);
      if(choice||!eligible.some(reach))return choice||decoys[0];
    }
    if(!eligible.length)return null;
    if(!eligible.some(t=>t.evPath))return delegate(e,eligible);
    const cells=e.root||evImmobile(e)?[]:reachable(e,enemyMove(e)),r=enemyRange(e);
    const options=eligible.filter(t=>distance(e,t)<=r||cells.some(c=>distance(c,t)<=r));
    const pool=options.length?options:eligible,normal=pool.filter(t=>!t.evPath);
    return delegate(e,normal.length?normal:pool);
  };

  const spectralReserved=delegate=>function(p){
    const {alive,freePath,canUseSkill}=context;
    return !!(alive(p)&&freePath(p,'evpath')&&canUseSkill(p,'evpath'))||delegate(p);
  };

  const travelMove=delegate=>e=>e.kind63==='head'?0:Math.max(0,delegate(e)-(e.surfSlow||0));

  return {
    reachable,availableSkills,abilityRange,rangePreview,chooseEnemyTarget,pendingReserved,
    enemyRange,enemyMove,zoneReach31,routes38,
    equipmentRange,leadershipReserved,spectralTarget,spectralReserved,travelMove
  };
}
