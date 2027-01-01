import { ULTIMATE_LEVEL } from '../data/player-progression.mjs';
import { STONE_SKILL, ammoCount } from './ammunition.mjs';
import { AC_TACHION_COST, TACHION_CAPACITY } from '../data/classes/arcanista/abilities.mjs';

export const firmamentRange = rank => rank >= 3 ? 2 : Number(rank > 0);
export const rankedLevelBonus = (rank, level) => rank >= 2 ? level : rank === 1 ? Math.floor(level / 2) : 0;

export function arcaneActionCost(actor, key) {
  return key === 'acWish' ? 4 : key === 'acVamp' || key === 'acTeleport' && !actor.acUsed?.[key] ? 0 : 1;
}

export function acDrainForcePower(p,n,effectiveAttr) {
  return n+1+Math.floor(effectiveAttr(p,3)/2);
}

export function validRewindState(value) {
  return !!value && ['x','y','hp','fv'].every(k=>Number.isSafeInteger(value[k])) &&
    value.x>=0 && value.x<10 && value.y>=0 && value.y<10 && value.hp>0 && value.fv>=0;
}

export function createArcaneRules(context) {
  function acR(p,k){
    return p?.cls==='arcanista'?((0,context.hasTalent)(p,k+'3')?3:(0,context.hasTalent)(p,k+'2')?2:Number((0,context.hasTalent)(p,k))):0
  }
  const talentOptionsLayer = delegate => function(p){
    return p.cls==='arcanista'?Object.entries(context.AC_TAL).flatMap(([k,v])=>v[3]?[k,k+'2',k+'3']:v[2]?[k,k+'2']:[k]):delegate(p)
  };
  function acN(p,k){
    return (0,context.rank)(p,k)||1
  }
  function acUse(p,k){
    return p.acUsed?.[k]||0
  }
  function acOnce(p,k){
    return p.acCombat?.[k]||0
  }
  function acActions(p,k){
    return arcaneActionCost(p,k)
  }
  function acTachionCost(k){
    return AC_TACHION_COST[k]||0
  }
  function acTarget(p){
    return (context.state?.party||[]).find(a=>a.id===context.acAlly&&(0,context.alive)(a))||p
  }
  const canUseLayer = delegate => function(p,k){
    if(context.acOmni?.owner===p?.id&&k!=='acOmniNext')return false;
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k);
    if(p.cls!=='arcanista'||!(0,context.personalUsable)(p)||!(0,context.rank)(p,k)||(0,context.normBlocked)(p,k)||p.actions<acActions(p,k))return false;
    if(context.AC_ULT.includes(k)&&(p.level<ULTIMATE_LEVEL||p.ultUsed))return false;
    if(context.AC_ONCE.includes(k)&&acOnce(p,k))return false;
    if(context.AC_TURN.includes(k)&&acUse(p,k)>=(k==='acTeleport'&&acR(p,'acDouble')?2:1))return false;
    const tCost=acTachionCost(k);
    if(tCost>0&&(p.ecoBorrowing||context.ecoCtx?.p===p||Math.min(TACHION_CAPACITY,Math.max(0,p.acTachions||0))<tCost))return false;
    if(k==='acTransfusion'){
      const st=(0,context.getStats)(p);
      if(p.hp>=st.hp&&p.fv>=st.fv)return false;
    }
    return true
  };
  const volleyDescription = (p,n) => `${Math.min(5,3+Number(n>=3)+Number(n>=5))} proyectiles; daño normal +${2+Number(n>=2)+Number(n>=4)} cada uno; una vez por turno.`+(acR(p,'acCarve')?` Tallado: +${acR(p,'acCarve')} daño por piedra${acR(p,'acCarve')===3?', con Filo e incrustación':''}.`:'');
  const definitionLayer = delegate => function(p,k){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k);
    let d=context.ARC[k],n=acN(p,k),cost=k==='acTeleport'&&acOnce(p,k)<acR(p,'acJump')?0:(0,context.rankedFVCost)(p,k);
    let r=k==='acVolley'?(0,context.ammoRange)(p,ammoCount(p,context.acAmmo)>0?context.acAmmo:STONE_SKILL):k==='acTeleport'?(0,context.getStats)(acTarget(p)).move+1+n:k==='acHyper'?9:k==='acOmni'?(0,context.getStats)(p).move+2:(0,context.abilityRange)(p,k);
    if(d[1]!=='self'&&!context.AC_MELEE.includes(k))r+=firmamentRange(acR(p,'acSky'));
    const tCost=acTachionCost(k);
    const tachLabel=tCost?' · '+tCost+' '+(tCost>1?'taquiones':'taquión'):'';
    const text=k==='acStar'?`${n+2} daño base a enemigos en radio 1 · 25 % del daño con armas y poder de área · 1 acción · 1 taquión.`:k==='acVolley'?volleyDescription(p,n)+' · 1 acción.':newArcaneDescription(p,k,n);
    return [d[0],d[1],r,cost+(0,context.normMax)(p,'normInterf'),text??(d[4]+' · '+acActions(p,k)+' acción(es)'+tachLabel+'.')]
  };
  const targetLayer = delegate => function(p,k,x,y){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k,x,y);
    if(!(0,context.canUseSkill)(p,k))return false;
    let d=(0,context.skillDef)(p,k),t=(0,context.at)(x,y),q={x,y};
    if(k==='acTeleport'){
      let a=acTarget(p);
      return (0,context.free)(x,y)&&(0,context.distance)(p,a)<=(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+firmamentRange(acR(p,'acSky'))+acN(p,k))&&(0,context.distance)(a,q)<=d[2]
    }
    if(k==='acHyper')return (0,context.distance)(p,q)>0&&(0,context.distance)(p,q)<=d[2];
    if((0,context.distance)(p,q)>d[2])return false;
    if(k==='acStar')return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<10&&y>=0&&y<10&&!(0,context.wall)(x,y);
    if(d[1]==='self')return t===p;
    if(d[1]==='empty')return (0,context.free)(x,y);
    if(d[1]==='ally'){
      if(!(0,context.alive)(t)||!t.id.startsWith('p'))return false;
      if(k==='acTimeRewind')return validRewindState(t.acPrevState);
      return true;
    }
    if(!(0,context.alive)(t)||!(0,context.normEnemy)(t))return false;
    if(['acWish','acSheep','acPetrify'].includes(k)&&(0,context.distBoss)(t))return false;
    if(k==='acPetrify'&&(t.petrifyImmune||(0,context.immune31)(t)))return false;
    if(k==='acSleep'&&(0,context.immune31)(t))return false;
    if(['acExtract','acEmbed'].includes(k))return (0,context.acNum)(t,p)>0||k==='acExtract'&&acR(p,'acMass')&&context.state.enemies.some(e=>(0,context.alive)(e)&&(0,context.distance)(e,t)<=acR(p,'acMass')&&(0,context.acNum)(e,p));
    if(k==='acOmni')return acAdjacent(t).length>0;
    return true
  };
  function acAdjacent(t){
    let a=[];
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&(0,context.free)(t.x+dx,t.y+dy))a.push({x:t.x+dx,y:t.y+dy});
    return a
  }
  const spendLayer = delegate => function(p,k){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k);
    let need=acActions(p,k);
    p.acCastRange=(0,context.skillDef)(p,k)[2];
    const tCost=acTachionCost(k);
    if(tCost>0&&p.cls==='arcanista'&&!p.ecoBorrowing&&context.ecoCtx?.p!==p){
      const cur=Math.min(TACHION_CAPACITY,Math.max(0,Math.floor(p.acTachions||0)));
      p.acTachions=Math.max(0,cur-tCost);
    }
    delegate(p,k);
    p.actions=Math.max(0,p.actions+1-need);
  };
  const specialTargetLayer = delegate => function(p,k,x,y){
    let t=(0,context.at)(x,y);
    if(k==='acOmniNext')return !!context.acOmni&&context.acOmni.owner===p.id&&(0,context.alive)(t)&&(0,context.normEnemy)(t)&&(0,context.distance)(p,t)<=(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2+firmamentRange(acR(p,'acSky')))&&(context.acOmni.hits[t.id]||0)<2&&acAdjacent(t).length>0;
    if(k==='acUbiSwap')return !!t?.acUbi&&t.owner===p.id&&!p.acUsed?.ubiSwap;
    return delegate(p,k,x,y)
  };
  const pendingLayer = delegate => function(p){
    return delegate(p)||!!context.acOmni||['acTeleport','acVamp'].some(k=>p.cls==='arcanista'&&(0,context.canUseSkill)(p,k)&&acActions(p,k)===0)
  };
  function newArcaneDescription(p,k,n) {
    if (!context.ARC[k] || !newSkills.has(k)) return null;
    const cost=(0,context.rankedFVCost)(p,k,n);
    let text=context.ARC[k][4];
    if(k==='acSleep')text=`1 acción · ${cost} FV · Elimina 2 acciones del objetivo en su próximo turno. No consume ni genera taquiones. Una vez por turno. ${text}`;
    if(k==='acPhotonGeyser')text=`1 acción · ${cost} FV · Consume 1 taquión · ${n+6} daño base de energía arcana + arma y Astucia. ${text}`;
    if(k==='acTransfusion')text=`1 acción · ${cost} FV · Consume 1 taquión · Recupera ${n+2} PS y ${1+Math.floor(n/2)} FV propios. ${text}`;
    if(k==='acStrangle')text=`1 acción · ${cost} FV · Consume 1 taquión · ${n+4} daño base + arma y Astucia y aturde 1 turno. ${text}`;
    if(k==='acDrainForce')text=`1 acción · ${cost} FV · Genera 1 carga · ${n+3} daño base + arma y Astucia; reduce ${acDrainForcePower(p,n,context.effectiveAttr)} el poder ofensivo de habilidades enemigas y aumenta +${acDrainForcePower(p,n,context.effectiveAttr)} el tuyo. Una vez por turno. ${text}`;
    if(k==='acDrainWill')text=`1 acción · ${cost} FV · Genera 1 carga · ${n+2} daño base + arma y Astucia; transfiere 1 FV disponible del enemigo. Una vez por combate. ${text}`;
    if(k==='acAbyssDevour')text=`1 acción · ${cost} FV · Genera 1 taquión directamente · ${n+4} daño base + arma y Astucia y recupera hasta ${n+3} PS. Una vez por turno. ${text}`;
    if(k==='acDrainSoul')text=`1 acción · ${cost} FV · Consume 2 taquiones · ${n+5} daño base + arma y Astucia; recupera hasta ${n+3} PS y transfiere 1 FV disponible. ${text}`;
    if(k==='acSingularCut')text=`1 acción · ${cost} FV · Consume 1 taquión · Solo cuerpo a cuerpo (alcance 1) · ${n+6} daño base + 100 % del arma y Astucia; crítico garantizado. ${text}`;
    if(k==='acGravityPull')text=`1 acción · ${cost} FV · Consume 1 taquión · ${n+3} daño base + arma y Astucia y atrae ${n+3} casillas. ${text}`;
    if(k==='acPetrify')text=`1 acción · ${cost} FV · Consume 3 taquiones · Neutraliza definitivamente a un enemigo no jefe; respeta inmunidades. Una vez por combate. ${text}`;
    if(k==='acTimeRewind')text=`1 acción · ${cost} FV · Consume 2 taquiones · Restaura posición, PS y FV previos de un aliado vivo. No recupera acciones ni reinicia el combate. Una vez por combate. ${text}`;
    return text;
  }
  const newSkills=new Set(['acSleep','acPhotonGeyser','acTransfusion','acStrangle','acDrainForce','acDrainWill',
    'acAbyssDevour','acDrainSoul','acSingularCut','acGravityPull','acPetrify','acTimeRewind']);
  const descriptionLayer = delegate => function(p,k,n=acN(p,k)){
    if(!context.ARC[k])return delegate(p,k,n);
    let text=context.ARC[k][4];
    if(k==='acStar')return `${n+2} daño base en radio 1 · 25 % del daño con armas y poder de área · 1 acción · 1 taquión.`;
    if(k==='acDis'||k==='acVoid')text=`${n+3} daño base + arma y Astucia`+(k==='acVoid'?'; crítico garantizado; no genera taquiones; una vez por turno.':'.');
    if(k==='acVolley')text=volleyDescription(p,n);
    if(k==='acExtract'||k==='acEmbed')text=`${n+(k==='acEmbed'?2:0)} daño por proyectil; `+(k==='acExtract'?'recupera munición.':'destruye munición.');
    return newArcaneDescription(p,k,n)??text;
  };
  return {
    acR,
    talentOptionsLayer,
    acN,
    acUse,
    acOnce,
    acActions,
    acTachionCost,
    acTarget,
    canUseLayer,
    definitionLayer,
    targetLayer,
    acAdjacent,
    spendLayer,
    specialTargetLayer,
    pendingLayer,
    descriptionLayer
  };
}
