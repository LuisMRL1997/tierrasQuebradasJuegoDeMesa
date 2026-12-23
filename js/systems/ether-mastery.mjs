// Éter: Maestría y Entumecimiento.
export function createEtherMastery(context) {
  function evMastery(p){
    return (p?.cls==='evocador'||(0,context.adapted)(p)==='evocador')?Math.floor(((0,context.effectiveAttr)(p,8)||0)/3):0;
  }
  function evNumb(p){
    return Number.isSafeInteger(p?.evNumbLoads)?Math.max(0,p.evNumbLoads):0;
  }
  function evDebt(p){
    return Number.isSafeInteger(p?.evActionDebt)?Math.max(0,p.evActionDebt):0;
  }
  function evLoseActions(p){
    let lost=Math.min(Math.max(0,p.actions||0),evDebt(p));
    if(!lost)return 0;
    p.actions-=lost;
    p.evActionDebt=evDebt(p)-lost;
    if(p.actions===0)p.evFrozenTurn=true;
    (0,context.log)(p.name+' · Entumecimiento: pierde '+lost+' acción(es); quedan '+p.evActionDebt+' pendientes.');
    return lost;
  }
  function evOverexert(p,deficit){
    if(p.cls!=='evocador'||deficit<=0)return;
    let total=evNumb(p)+deficit,cycles=Math.floor(total/5);
    p.evNumbLoads=total%5;
    p.evActionDebt=evDebt(p)+5*cycles;
    (0,context.log)(p.name+' gana '+deficit+' carga(s) de Entumecimiento propio · '+p.evNumbLoads+'/5.');
    if(cycles){
      (0,context.log)(p.name+' queda congelado: '+5*cycles+' acciones de penalización.');
      evLoseActions(p);
    }
  }
  function beginEvocationControlTurn(p){
    if(!(0,context.alive)(p))return;
    p.evFrozenTurn=false;
    (0,context.beginEvocationTurn)(p);
    if(['evocador','mistico'].includes(p.cls)&&(0,context.alive)(p))evLoseActions(p);
  }
  function evStrikeRank(p){
    return p?.cls==='evocador'&&(0,context.hasTalent)(p,'evStrike3')?3:(0,context.evRank)(p,'evStrike')
  }
  const ev107EnemyDamageLayer = delegate => function(e,t,n,magic){
    const reflect=(0,context.alive)(t)&&(0,context.alive)(e)&&n>0&&(0,context.distance)(e,t)===1&&(e.range||1)===1?evMastery(t):0;
    let v=delegate(e,t,n,magic);
    if(reflect&&!t.dodged&&(0,context.alive)(e))(0,context.evTick)(e,reflect,'Maestría de Éter · reflejo');
    return v;
  };
  const ev107PersonalLayer = delegate => function(p){
    return !p?.evFrozenTurn&&delegate(p);
  };
  const ev107CanLayer = delegate => function(p,k){
    return !p?.evFrozenTurn&&delegate(p,k);
  };
  const ev107ValidLayer = delegate => function(p,k,x,y){
    return !p?.evFrozenTurn&&delegate(p,k,x,y);
  };
  const ev107NewLayer = delegate => function(){
    for(const p of context.state.party){
      delete p.evNumbLoads;
      delete p.evActionDebt;
      delete p.evFrozenTurn;
    }
    return delegate();
  };
  return {
    evMastery,
    evNumb,
    evDebt,
    evLoseActions,
    evOverexert,
    beginEvocationControlTurn,
    ev107EnemyDamageLayer,
    ev107PersonalLayer,
    ev107CanLayer,
    ev107ValidLayer,
    ev107NewLayer,
    evStrikeRank
  };
}
