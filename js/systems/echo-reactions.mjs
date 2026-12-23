export function createEchoReactions(context) {
  function shareDamage(t,v){
    if(!v||!t.id.startsWith('p'))return v;
    for(let m of context.state.party){
      let r=(0,context.echoRank)(m,'ecoGuard');
      if((0,context.immune31)(m)||!r||m.copyAlly!==t.id||!(0,context.alive)(m)||!m.fv)continue;
      let n=Math.min(v,m.hp,[0,2,Math.max(2,m.level),m.level+2][r]);
      if(!n)break;
      v-=n;
      m.hp-=n;
      (0,context.log)(m.name+' · Enlace recibe '+n+' de daño por '+t.name+'.');
      if(!(0,context.alive)(m))(0,context.loseLink)(m)
    }
    return v
  }

  function reprisal(m,v){
    let r=(0,context.echoRank)(m,'ecoReturn');
    if(!r||!m.copyEnemy||!v)return v;
    let t=context.state.enemies.find(e=>e.id===m.copyEnemy.id&&(0,context.alive)(e));
    if(!t)return v;
    let n=Math.min(v,t.hp,[0,2,Math.max(2,m.level),m.level+2][r]);
    let old=context.echoRealTarget,ctx=context.normContext,att=context.echoAttacker,wp=context.wildPeriodic;
    try{
      context.echoRealTarget=t;
      context.normContext=null;
      context.echoAttacker=null;
      context.wildPeriodic=true;
      (0,context.damage)(t,n)
    }
    finally{
      context.echoRealTarget=old;
      context.normContext=ctx;
      context.echoAttacker=att;
      context.wildPeriodic=wp
    }
    (0,context.log)(m.name+' · Represalia desvía '+n+' de daño a '+t.name+'.');
    return v-n
  }

  function resolveResonance(){
    let q=context.echoMatch;
    if(!q)return;
    context.echoMatch=null;
    for(let m of q.list){
      if(!(0,context.alive)(m)||!(0,context.alive)(q.p)||m.copyAlly!==q.p.id)continue;
      for(let p of (0,context.echoRank)(m,'ecoRes')===2?[q.p,m]:[q.p]){
        if(p.fv<(0,context.getStats)(p).fv){
          p.fv++;
          (0,context.log)(p.name+' · Resonancia recupera 1 FV.')
        }
      }
    }
  }

  function trackResonance(p,k,x,y){
    if(p.copyAlly&&(0,context.echoRank)(p,'ecoRes')&&(0,context.availableSkills)(p).includes(k)&&!['link','imitate','acStar'].includes(k)){
      (p.ecoCasts??={})[k]=context.state.round;
      return
    }
    let list=context.state.party.filter(m=>m.copyAlly===p.id&&m.ecoCasts?.[k]===context.state.round&&(0,context.alive)(m)&&(0,context.echoRank)(m,'ecoRes'));
    if(list.length&&(0,context.valid)(p,k,x,y))context.echoMatch={p,list}
  }
  return { shareDamage, reprisal, resolveResonance, trackResonance };
}
