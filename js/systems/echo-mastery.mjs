export function createEchoMastery(context) {
  function ecoRecover(p){
    if(p.cls!=='mistico')return 0;
    let total=Math.floor((0,context.effectiveAttr)(p,8)/3)*(p.ecoSelfActive?2:1),n=Math.min(Math.max(0,(0,context.getStats)(p).fv-p.fv),total);
    if(n>0){
      p.fv+=n;
      (0,context.log)(p.name+' · Eco recupera '+n+' FV.')
    }
    let bonus=(total-n)*(0,context.echoRank)(p,'ecoOverflow');
    if(bonus)(0,context.log)(p.name+' · Persistencia +'+bonus+' de daño.');
    return bonus
  }

  function echoFocus(p){
    if(p.fv===0&&!p.focusUsed&&(0,context.hasTalent)(p,'focus')){
      p.fv=1;
      p.focusUsed=true;
      (0,context.log)(p.name+' · Concentración recupera 1 FV.')
    }
  }

  function freeEchoRest(p){
    return p?.cls==='mistico'&&(0,context.echoRank)(p,'ecoRest')===2&&!p.ecoRestFreeUsed&&!p.evFrozenTurn
  }

  function echoStarReady(p){
    return p?.ecoStars>0&&(0,context.adapted)(p)==='arcanista'&&context.state.enemies.some(t=>(0,context.alive)(t)&&(0,context.distance)(p,t)<=(0,context.acStarRange)(p))
  }

  const pendingLayer = delegate => p=>echoStarReady(p)||delegate(p);

  const starTargetLayer = delegate => function(p,k,x,y){
    if(p?.cls==='mistico'&&k==='acStar'){
      let t=(0,context.at)(x,y);
      return echoStarReady(p)&&!!t&&(0,context.alive)(t)&&context.state.enemies.includes(t)&&(0,context.distance)(p,t)<=(0,context.acStarRange)(p)
    }
    return delegate(p,k,x,y)
  };

  const starUseLayer = delegate => function(p,k){
    if(p?.cls==='mistico'&&k==='acStar')return echoStarReady(p);
    return delegate(p,k)
  };

  const starBookLayer = delegate => function(p){
    let a=delegate(p);
    if(p.cls==='mistico'&&echoStarReady(p))a.push('acStar');
    return a
  };
  return { ecoRecover, echoFocus, freeEchoRest, echoStarReady, pendingLayer, starTargetLayer, starUseLayer, starBookLayer };
}
