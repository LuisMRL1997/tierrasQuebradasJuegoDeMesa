import { firmamentRange } from './arcane-rules.mjs';
export function createArcaneStars(context) {
  function acStarCount(p){
    return p?.cls==='arcanista'?Math.floor(Math.max(0,(0,context.effectiveAttr)(p,8))/3):0
  }
  function acStarRange(p){
    return (0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2)
  }
  function acStarReady(p){
    return p?.cls==='arcanista'&&(0,context.alive)(p)&&context.state?.phase==='battle'&&!!(0,context.canUseSkill)(p,'acStar')
  }
  const canUseLayer = delegate => function(p,k){
    if(p?.cls!=='arcanista')return delegate(p,k);
    if((0,context.acBlind)(p))return k==='rest'&&delegate(p,k);
    if(k==='move'&&(0,context.getStats)(p).move===0)return false;
    let d=(0,context.skillDef)(p,k);
    if(d&&['enemy','empty','area','ally','any'].includes(d[1])&&d[2]===0&&d[1]!=='ally')return false;
    return delegate(p,k)
  };
  const targetLayer = delegate => function(p,k,x,y){
    if(p?.cls!=='arcanista')return delegate(p,k,x,y);
    if((0,context.acBlind)(p)&&k!=='rest')return false;
    if(k==='acUbiSwap'&&(0,context.distance)(p,{x,y})>(0,context.acVisionRange)(p,9))return false;
    if(k==='acOmniNext'&&(0,context.distance)(p,{x,y})>(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2+firmamentRange((0,context.acR)(p,'acSky'))))return false;
    return delegate(p,k,x,y)
  };
  // Impacto fijo reservado a la habilidad histórica 'stars'; no es la nueva Maestría.
  function star58(p,t){
    if(!(0,context.alive)(t))return 0;
    const prev=context.starTarget58;
    context.starTarget58=t;
    try{return (0,context.battleHit)(p,t,1)}finally{context.starTarget58=prev}
  }
  const starActionLayer = delegate => function(x,y){
    let p=(0,context.current)();
    if(p?.cls==='arcanista'&&!(0,context.valid)(p,context.selected,x,y))return;
    return delegate(x,y)
  };
  function beginArcaneStarsTurn(next, p){
    next(p);
    if(p.cls==='arcanista'&&(0,context.alive)(p)){
      p.acFadeThisTurn=false;
      if(p.acStars!==undefined)p.acStars=0; // Las reservas antiguas dejan de ser utilizables.
    }
  }
  function endArcaneStarsTurn(next){
    let p=(0,context.current)();
    if(context.state?.phase==='battle'&&p?.cls==='arcanista'&&!p.windPending){
      if(p.acStars!==undefined)p.acStars=0;
      if((0,context.alive)(p))(0,context.acFadeFinish)(p)
    }
    return next()
  }
  const pendingLayer = delegate => function(p){
    return delegate(p)
  };
  const itemLayer = delegate => function(p,k,conj){
    return !(p?.cls==='arcanista'&&((0,context.acBlind)(p)))&&delegate(p,k,conj)
  };
  const throwLayer = delegate => function(p,k){
    return !(p?.cls==='arcanista'&&((0,context.acBlind)(p)))&&delegate(p,k)
  };
  const repairLayer = delegate => function(p){
    return !(p?.cls==='arcanista'&&((0,context.acBlind)(p)))&&delegate(p)
  };
  const restLayer = delegate => function(){
    return delegate()
  };
  return {
    acStarCount,
    acStarRange,
    acStarReady,
    canUseLayer,
    targetLayer,
    star58,
    starActionLayer,
    beginArcaneStarsTurn,
    endArcaneStarsTurn,
    pendingLayer,
    itemLayer,
    throwLayer,
    repairLayer,
    restLayer
  };
}
