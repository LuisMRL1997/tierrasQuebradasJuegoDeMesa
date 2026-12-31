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

  // Compatibilidad del contexto: Adaptación ya no crea proyectiles gratuitos.
  const echoStarReady = () => false;
  const pendingLayer = delegate => p=>delegate(p);
  const starTargetLayer = delegate => (p,k,x,y)=>delegate(p,k,x,y);
  const starUseLayer = delegate => (p,k)=>delegate(p,k);
  const starBookLayer = delegate => p=>delegate(p);

  return { ecoRecover, echoFocus, freeEchoRest, echoStarReady, pendingLayer, starTargetLayer, starUseLayer, starBookLayer };
}
