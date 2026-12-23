export function createArcaneProjectiles(context) {
  function acCount(p){
    return Math.min(5,3+Number((0,context.acN)(p,'acVolley')>=3)+Number((0,context.acN)(p,'acVolley')>=5))
  }
  function acEmbedded(t,p){
    return t.acEmbedded?.[p.id]||{}
  }
  function acNum(t,p){
    return Object.values(acEmbedded(t,p)).reduce((a,b)=>a+b,0)
  }
  function acStore(p,t,k){
    if(k==='throwStone'||!(0,context.alive)(t)||t.dodged)return;
    let key=k==='throwConj'?'conjknives':context.THROW_SKILLS[k];
    if(!key)return;
    let m=(t.acEmbedded??={})[p.id]??={};
    m[key]=(m[key]||0)+1
  }
  function acRecover(p,t){
    for(const [k,n] of Object.entries(acEmbedded(t,p))){
      if(k==='conjknives'){
        let a=(p.conjured??={}).conjknives??=[];
        for(let i=0;i<n;i++)a.push(2)
      }else p.inventory[k]=(p.inventory[k]||0)+n;
    }
    if(t.acEmbedded)delete t.acEmbedded[p.id]
  }
  return {
    acCount,
    acEmbedded,
    acNum,
    acStore,
    acRecover
  };
}
