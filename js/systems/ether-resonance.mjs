// Éter: resonancia y efectos ofensivos.
export function createEtherResonance(context) {
  function evRes(p,t,n,extra=0,add=false){
    if(!(0,context.alive)(t))return;
    let q=(0,context.evMap)(t,'evRes'),r=(0,context.evRank)(p,'evPersist'),num=Math.min(5,1+r+extra),old=q[p.id];
    q[p.id]={damage:n+1+((0,context.evRank)(p,'evProtect')>=2?p.level+2*Number((0,context.evRank)(p,'evProtect')>=3):0),count:add&&old?Math.min(5,old.count+1):Math.max(num,old?.count||0)};
  }
  function evDetonate(t,id){
    let q=t.evRes?.[id];
    if(!q||!(0,context.alive)(t))return false;
    if(--q.count<=0)delete t.evRes[id];
    (0,context.evTick)(t,q.damage,'Resonancia');
    return true;
  }
  function evOffense(e,t){
    if(!(0,context.alive)(e))return;
    for(const [id,q] of Object.entries(e.wither31||{})){
      const p=(0,context.evOwner)(id);
      if(p){
        if((0,context.evRank)(p,'evWitherRes')>=2)q.resonance=Math.min(Number.MAX_SAFE_INTEGER,(q.resonance||0)+1);
        (0,context.evMist)(p,e,q.loads);
      }
    }
    for(const [id,q] of Object.entries(e.evRes||{})){
      let p=(0,context.evOwner)(id);
      if(p&&((0,context.alive)(p)||t.id===id)&&(t.id===id||(0,context.evRank)(p,'evProtect')&&(t.evShield?.owner===id||context.evAttackShieldOwner===id)))evDetonate(e,id);
      if(!(0,context.alive)(e))return;
    }
    for(const [id,q] of Object.entries(e.evMortify||{})){
      let p=(0,context.evOwner)(id);
      if(q.hits<1+Number((0,context.evRank)(p,'evTorment')>=2)){
        q.hits++;
        (0,context.evTick)(e,q.damage,'Mortificar');
      }
      if(!(0,context.alive)(e))return;
    }
    for(const [id,q] of Object.entries(e.evTear||{})){
      (0,context.evTick)(e,q.damage,'Desgarro espiritual');
      if((0,context.alive)(e)&&(0,context.evRank)((0,context.evOwner)(id),'evDetach')===2)(0,context.evMist)((0,context.evOwner)(id),e,1);
      if(!(0,context.alive)(e))return;
    }
  }
  return {
    evRes,
    evDetonate,
    evOffense
  };
}
