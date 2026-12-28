export function createArcaneRules(context) {
  function acR(p,k){
    return p?.cls==='arcanista'?((0,context.hasTalent)(p,k+'3')?3:(0,context.hasTalent)(p,k+'2')?2:Number((0,context.hasTalent)(p,k))):0
  }
  const talentOptionsLayer = delegate => function(p){
    return p.cls==='arcanista'?Object.entries(context.AC_TAL).flatMap(([k,v])=>v[3]?[k,k+'2',k+'3']:v[2]?[k,k+'2']:[k]):delegate(p)
  };
  function acN(p,k){
    return (0,context.rank)(p,k)||1
  }
  function acUse(p,k){
    return p.acUsed?.[k]||0
  }
  function acOnce(p,k){
    return p.acCombat?.[k]||0
  }
  function acActions(p,k){
    return k==='acWish'?4:k==='acGather'||k==='acVamp'||k==='acTeleport'&&!acUse(p,k)?0:1
  }
  function acTarget(p){
    return (context.state?.party||[]).find(a=>a.id===context.acAlly&&(0,context.alive)(a))||p
  }
  const canUseLayer = delegate => function(p,k){
    if(context.acOmni?.owner===p?.id&&k!=='acOmniNext')return false;
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k);
    if(p.cls!=='arcanista'||!(0,context.personalUsable)(p)||!(0,context.rank)(p,k)||(0,context.normBlocked)(p,k)||p.actions<acActions(p,k))return false;
    if(context.AC_ULT.includes(k)&&(p.level<5||p.ultUsed))return false;
    if(context.AC_ONCE.includes(k)&&acOnce(p,k))return false;
    if(context.AC_TURN.includes(k)&&acUse(p,k)>=(k==='acTeleport'&&acR(p,'acDouble')?2:1))return false;
    if(k==='acVolley'&&!context.AC_AMMO.some(a=>(0,context.wildAmmoCount)(p,a)>=(0,context.acCount)(p)))return false;
    return true
  };
  const definitionLayer = delegate => function(p,k){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k);
    let d=context.ARC[k],n=acN(p,k),cost=k==='acTeleport'&&acOnce(p,k)<acR(p,'acJump')?0:(0,context.rankedFVCost)(p,k);
    let r=k==='acVolley'?(0,context.ammoRange)(p,context.acAmmo):k==='acTeleport'?(0,context.getStats)(acTarget(p)).move+1+n:k==='acHyper'?9:k==='acOmni'?(0,context.getStats)(p).move+2:(0,context.abilityRange)(p,k);
    if(d[1]!=='self'&&!context.AC_MELEE.includes(k))r+=acR(p,'acSky');
    return [d[0],d[1],r,cost+(0,context.normMax)(p,'normInterf'),d[4]+' · '+acActions(p,k)+' acción(es).']
  };
  const targetLayer = delegate => function(p,k,x,y){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k,x,y);
    if(!(0,context.canUseSkill)(p,k))return false;
    let d=(0,context.skillDef)(p,k),t=(0,context.at)(x,y),q={x,y};
    if(k==='acTeleport'){
      let a=acTarget(p);
      return (0,context.free)(x,y)&&(0,context.distance)(p,a)<=(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+acR(p,'acSky')+acN(p,k))&&(0,context.distance)(a,q)<=d[2]
    }
    if(k==='acHyper')return (0,context.distance)(p,q)>0&&(0,context.distance)(p,q)<=d[2];
    if(k==='acVolley'&&(0,context.wildAmmoCount)(p,context.acAmmo)<(0,context.acCount)(p))return false;
    if((0,context.distance)(p,q)>d[2])return false;
    if(d[1]==='self')return t===p;
    if(d[1]==='empty')return (0,context.free)(x,y);
    if(d[1]==='ally')return (0,context.alive)(t)&&t.id.startsWith('p');
    if(!(0,context.alive)(t)||!(0,context.normEnemy)(t))return false;
    if(['acWish','acSheep'].includes(k)&&(0,context.distBoss)(t))return false;
    if(['acExtract','acEmbed'].includes(k))return (0,context.acNum)(t,p)>0||k==='acExtract'&&acR(p,'acMass')&&context.state.enemies.some(e=>(0,context.alive)(e)&&(0,context.distance)(e,t)<=acR(p,'acMass')&&(0,context.acNum)(e,p));
    if(k==='acOmni')return acAdjacent(t).length>0;
    return true
  };
  function acAdjacent(t){
    let a=[];
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&(0,context.free)(t.x+dx,t.y+dy))a.push({x:t.x+dx,y:t.y+dy});
    return a
  }
  const spendLayer = delegate => function(p,k){
    if(!Object.hasOwn(context.ARC,k))return delegate(p,k);
    let need=acActions(p,k);
    p.acCastRange=(0,context.skillDef)(p,k)[2];
    delegate(p,k);
    p.actions=Math.max(0,p.actions+1-need);
  };
  const specialTargetLayer = delegate => function(p,k,x,y){
    let t=(0,context.at)(x,y);
    if(k==='acOmniNext')return !!context.acOmni&&context.acOmni.owner===p.id&&(0,context.alive)(t)&&(0,context.normEnemy)(t)&&(0,context.distance)(p,t)<=(0,context.acVisionRange)(p,(0,context.acRawMove)(p)+2+acR(p,'acSky'))&&(context.acOmni.hits[t.id]||0)<2&&acAdjacent(t).length>0;
    if(k==='acUbiSwap')return !!t?.acUbi&&t.owner===p.id&&!p.acUsed?.ubiSwap;
    return delegate(p,k,x,y)
  };
  const pendingLayer = delegate => function(p){
    return delegate(p)||!!context.acOmni||['acGather','acTeleport','acVamp'].some(k=>p.cls==='arcanista'&&(0,context.canUseSkill)(p,k)&&acActions(p,k)===0)
  };
  const descriptionLayer = delegate => function(p,k,n=acN(p,k)){
    if(!context.ARC[k])return delegate(p,k,n);
    let text=context.ARC[k][4];
    if(k==='acDis'||k==='acVoid')text=`${n+3} daño base + arma y Astucia`+(k==='acVoid'?'; crítico garantizado; una vez por turno.':'.');
    if(k==='acVolley')text=`${Math.min(5,3+Number(n>=3)+Number(n>=5))} proyectiles; daño normal +${2+Number(n>=2)+Number(n>=4)} cada uno; una vez por turno.`;
    if(k==='acExtract'||k==='acEmbed')text=`${n+(k==='acEmbed'?2:0)} daño por proyectil; `+(k==='acExtract'?'recupera munición.':'destruye munición.');
    return text;
  };
  return {
    acR,
    talentOptionsLayer,
    acN,
    acUse,
    acOnce,
    acActions,
    acTarget,
    canUseLayer,
    definitionLayer,
    targetLayer,
    acAdjacent,
    spendLayer,
    specialTargetLayer,
    pendingLayer,
    descriptionLayer
  };
}
