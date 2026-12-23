export function createEchoTurns(context) {
  function beginMysticTurn(p){
    if(p?.cls==='mistico'){
      p.ecoCleansed=false;
      (0,context.ecoClear)(p);
      p.ecoSpeedGranted=0
    }
    return (0,context.beginArcaneStarsTurn)(p)
  }

  function endMysticTurn(){
    (0,context.ecoRestore)();
    let p=(0,context.current)();
    if(p?.cls==='mistico'&&!p.windPending){
      (0,context.endSelf28)(p);
      (0,context.acFadeFinish)(p);
      p.acFadeThisTurn=false;
      p.wolf=p.tiger=p.bear=false;
      p.wolfTurns=0
    }
    return (0,context.endArcaneStarsTurn)()
  }

  const encounterLayer = delegate => function(){
    for(let p of context.state.party){
      delete p.copyAlly;
      p.ecoSelfActive=false;
      p.ecoStars=0;
      (0,context.ecoClear)(p);
      delete p.ecoAfter29;
      p.ecoSelfUsed=false;
      p.ecoRestFreeUsed=false;
      p.ecoCasts={};
      p.ecoCleansed=false;
      p.ecoSeen=[];
      p.ecoNext=0;
      p.ecoStars=0;
      p.imitationUsed=false;
      p.firstImitation=null;
      p.secondImitation=false
    }
    return delegate()
  };

  const checkLayer = delegate => function(){
    (0,context.ecoRestore)();
    (0,context.resolveResonance)();
    (0,context.checkLinks)();
    let b=delegate();
    if(context.state.phase!=='battle')context.state.party.forEach(context.ecoClear);
    return b
  };
  return { beginMysticTurn, endMysticTurn, encounterLayer, checkLayer };
}
