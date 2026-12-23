export function createArcaneStars(context) {
  function acStarCount(p){
    return p?.cls==='arcanista'?Math.floor(Math.max(0,(0,context.effectiveAttr)(p,8))/3):0
  }
  function acStarRange(p){
    return (0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2)
  }
  function acStarReady(p){
    return p?.cls==='arcanista'&&(0,context.alive)(p)&&context.state?.phase==='battle'&&(p.acStars||0)>0&&context.state.enemies.some(t=>(0,context.alive)(t)&&(0,context.distance)(p,t)<=acStarRange(p))
  }
  const canUseLayer = delegate => function(p,k){
    if(p?.cls!=='arcanista')return delegate(p,k);
    if(k==='acStar')return acStarReady(p);
    if(acStarReady(p))return false;
    if((0,context.acBlind)(p))return k==='rest'&&delegate(p,k);
    if(k==='move'&&(0,context.getStats)(p).move===0)return false;
    let d=(0,context.skillDef)(p,k);
    if(d&&['enemy','empty','area','ally','any'].includes(d[1])&&d[2]===0&&d[1]!=='ally')return false;
    return delegate(p,k)
  };
  const targetLayer = delegate => function(p,k,x,y){
    if(p?.cls!=='arcanista')return delegate(p,k,x,y);
    if(k==='acStar'){
      let t=(0,context.at)(x,y);
      return acStarReady(p)&&(0,context.alive)(t)&&(0,context.normEnemy)(t)&&(0,context.distance)(p,t)<=acStarRange(p)
    }
    if(acStarReady(p)||(0,context.acBlind)(p)&&k!=='rest')return false;
    if(k==='acUbiSwap'&&(0,context.distance)(p,{x,y})>(0,context.acVisionRange)(p,9))return false;
    if(k==='acOmniNext'&&(0,context.distance)(p,{x,y})>(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2+(0,context.acR)(p,'acSky')))return false;
    return delegate(p,k,x,y)
  };
  // La Maestría usa el daño de batalla compartido sin alterar su contexto anterior.
  function star58(p,t){
    if(!(0,context.alive)(t))return 0;
    const prev=context.starTarget58;
    context.starTarget58=t;
    try{return (0,context.battleHit)(p,t,1)}finally{context.starTarget58=prev}
  }
  const starActionLayer = delegate => function(x,y){
    let p=(0,context.current)();
    if(p?.cls==='arcanista'&&context.selected==='acStar'){
      if(!(0,context.valid)(p,'acStar',x,y))return;
      let t=(0,context.at)(x,y),old=context.normContext;
      p.acStars--;
      context.normContext=null;
      let v;
      try{
        v=star58(p,t)
      }finally{
        context.normContext=old
      }
      (0,context.log)(p.name+' · Lluvia de estrellas: '+v+' daño a '+t.name+' ('+p.acStars+' proyectil(es) restantes).');
      if((0,context.check)()||!acStarReady(p)){
        p.acStars=0;
        context.selected='move'
      }
      (0,context.save)();
      (0,context.render)();
      return
    }
    if(p?.cls==='arcanista'&&!(0,context.valid)(p,context.selected,x,y))return;
    return delegate(x,y)
  };
  function beginArcaneStarsTurn(p){
    (0,context.beginArcaneTurn)(p);
    if(p.cls==='arcanista'&&(0,context.alive)(p)){
      p.acFadeThisTurn=false;
      p.acStars=acStarCount(p);
      if(!acStarReady(p))p.acStars=0;
      if(p.acStars)(0,context.log)(p.name+' · Lluvia de estrellas: selecciona '+p.acStars+' objetivo(s).')
    }
  }
  function endArcaneStarsTurn(){
    let p=(0,context.current)();
    if(context.state?.phase==='battle'&&p?.cls==='arcanista'&&!p.windPending){
      p.acStars=0;
      if((0,context.alive)(p))(0,context.acFadeFinish)(p)
    }
    return (0,context.endArcaneTurn)()
  }
  const pendingLayer = delegate => function(p){
    return acStarReady(p)||delegate(p)
  };
  const itemLayer = delegate => function(p,k,conj){
    return !(p?.cls==='arcanista'&&(acStarReady(p)||(0,context.acBlind)(p)))&&delegate(p,k,conj)
  };
  const throwLayer = delegate => function(p,k){
    return !(p?.cls==='arcanista'&&(acStarReady(p)||(0,context.acBlind)(p)))&&delegate(p,k)
  };
  const repairLayer = delegate => function(p){
    return !(p?.cls==='arcanista'&&(acStarReady(p)||(0,context.acBlind)(p)))&&delegate(p)
  };
  const collectLayer = delegate => function(){
    let p=(0,context.current)();
    if(p?.cls==='arcanista'&&(acStarReady(p)||(0,context.acBlind)(p)))return;
    return delegate()
  };
  const tachLayer = delegate => function(){
    let p=(0,context.current)();
    if(p?.cls==='arcanista'&&(acStarReady(p)||(0,context.acBlind)(p)))return;
    return delegate()
  };
  const restLayer = delegate => function(){
    if(acStarReady((0,context.current)()))return;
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
    collectLayer,
    tachLayer,
    restLayer
  };
}
