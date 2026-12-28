export function createArcaneMastery(context) {
  function acFade(p){
    return ['arcanista','mistico'].includes(p?.cls)&&Number.isSafeInteger(p.acFadeLoads)?Math.max(0,p.acFadeLoads):0
  }
  function acFadeGain(p,n){
    if(p.cls!=='arcanista'||n<=0)return;
    p.acFadeLoads=acFade(p)+n;
    p.acFadeThisTurn=true;
    p.acFadeQuiet=0;
    (0,context.log)(p.name+' · Desvanecimiento +'+n+' (×'+p.acFadeLoads+'). Movimiento y alcance −'+p.acFadeLoads+'.')
  }
  function acFadeRemove(p,why){
    if(!acFade(p))return false;
    p.acFadeLoads--;
    (0,context.log)(p.name+' · '+why+': elimina 1 carga de Desvanecimiento (quedan '+p.acFadeLoads+').');
    if(!p.acFadeLoads){
      p.acFadeQuiet=0;
      p.acFadeRestCount=0
    }
    return true
  }
  function acFadeRest(p){
    if(!acFade(p))return;
    p.acFadeRestCount=(p.acFadeRestCount||0)+1;
    if(p.acFadeRestCount>=2){
      p.acFadeRestCount=0;
      acFadeRemove(p,'Descanso')
    }
  }
  function acFadeFinish(p){
    if(!acFade(p)){
      p.acFadeQuiet=0;
      return
    }
    if(p.acFadeThisTurn){
      p.acFadeQuiet=0;
      return
    }
    p.acFadeQuiet=(p.acFadeQuiet||0)+1;
    if(p.acFadeQuiet>=2){
      p.acFadeQuiet=0;
      acFadeRemove(p,'Recuperación natural')
    }
  }
  // Calcular el alcance sin penalización y restar las cargas una sola vez.
  function acUnfaded(fn){
    context.acRawVision++;
    try{
      return fn()
    }finally{
      context.acRawVision--
    }
  }
  function acVisionRange(p,n){
    return Math.max(0,n-(context.acRawVision?0:acFade(p)))
  }
  function acRawMove(p){
    return acUnfaded(()=>(0,context.getStats)(p).move)
  }
  const rangeLayer = delegate => function(p,k,n=(0,context.rank)(p,k)||1){
    if((p.cls!=='arcanista'&&!acFade(p))||context.acRawVision)return delegate(p,k,n);
    if(k==='move')return (0,context.getStats)(p).move;
    return acVisionRange(p,acUnfaded(()=>delegate(p,k,n)))
  };
  const ammoRangeLayer = delegate => function(p,k){
    if((p.cls!=='arcanista'&&!acFade(p))||context.acRawVision)return delegate(p,k);
    return acVisionRange(p,acUnfaded(()=>delegate(p,k)))
  };
  const definitionLayer = delegate => function(p,k){
    if(k==='acStar')return [context.S[k][0],'enemy',(0,context.acStarRange)(p),0,context.S[k][4]];
    if((p.cls!=='arcanista'&&!acFade(p))||context.acRawVision)return delegate(p,k);
    let d=acUnfaded(()=>delegate(p,k));
    if(!d)return d;
    if(k==='move')return [d[0],d[1],(0,context.getStats)(p).move,d[3],d[4]];
    return d[2]>0?[d[0],d[1],acVisionRange(p,d[2]),d[3],d[4]]:d
  };
  // La ceguera total exige movimiento y alcances dirigidos nulos.
  function acBlind(p){
    if(p?.cls!=='arcanista'||!acFade(p)||(0,context.getStats)(p).move>0)return false;
    let ks=['hit',...Object.keys(p.learned||{}).filter(k=>context.ARC[k]&&context.ARC[k][1]!=='self')];
    if(p.inventory?.stone)ks.push('throwStone');
    if(p.inventory?.knife)ks.push('throwKnife');
    if(p.inventory?.shuriken)ks.push('throwShuriken');
    if(p.inventory?.disc)ks.push('throwDisc');
    if(p.inventory?.tomahawk)ks.push('throwTomahawk');
    if(p.conjured?.conjknives?.length)ks.push('throwConj');
    return !ks.some(k=>((0,context.skillDef)(p,k)?.[2]||0)>0)&&!((0,context.acStarCount)(p)&&(0,context.acStarRange)(p)>0)
  }
  return {
    acFade,
    acFadeGain,
    acFadeRemove,
    acFadeRest,
    acFadeFinish,
    acUnfaded,
    acVisionRange,
    acRawMove,
    rangeLayer,
    ammoRangeLayer,
    definitionLayer,
    acBlind
  };
}
