export function createEchoBorrowing(context) {
  function echoSource(t){
    return (0,context.availableSkills)(t).find(k=>['spiral','lash','wounds','bomb','viridian','laser','strike','pulse','charge','stars','tempest','drain','rage','overload'].includes(k))||'laser'
  }

  function ecoSource(p){
    return p?.cls==='mistico'&&p.copyAlly&&context.state.party.find(a=>a.id===p.copyAlly&&a.cls!=='mistico')
  }

  function ecoRanks(p,a){
    if(!(0,context.rank)(p,'link'))return {};
    const free=Math.max(0,(0,context.wisdomFree)(p));
    const limit=Math.min(5,Math.floor((Math.sqrt(1+8*free)-1)/2)),r={};
    for(let k of (0,context.skillPool)(a)){
      // La expansión mantiene reservas, límites y campos ligados al Teurgo nativo.
      if(k.startsWith('rad'))continue;
      let n=(0,context.rank)(a,k);
      if(n&&limit&&(0,context.maxSkill26)(k)>1)r[k]=Math.min(n,limit)
    }
    return r
  }

  function ecoEnemyKeys(p){
    return p.copyEnemy?['echoBlow',...(p.copyEnemy.magic?['echoCast']:[])]:[]
  }

  function ecoRestore(){
    if(context.ecoCtx){
      Object.assign(context.ecoCtx.p,context.ecoCtx.old);
      context.ecoCtx=null
    }
  }

  function ecoBorrow(p,k,fn){
    let a=ecoSource(p);
    if(!a||!(0,context.availableSkills)(p).includes(k)||['link','imitate'].includes(k))return fn();
    let learned=ecoRanks(p,a),old={cls:p.cls,learned:p.learned,talents:p.talents};
    context.ecoCtx={p,old};
    Object.defineProperty(p,'ecoBorrowing',{value:true,writable:true,configurable:true});
    Object.assign(p,{cls:a.cls,learned,talents:[...old.talents.filter(k=>context.ECHO_PASSIVES.includes(k)),...(a.cls==='conjurador'?(0,context.specs)(a):[])]});
    try{
      return fn()
    }finally{
      ecoRestore()
      delete p.ecoBorrowing
    }
  }

  function echoRank(p,k){
    let ts=context.ecoCtx?.p===p?context.ecoCtx.old.talents:p?.talents;
    return ts?.includes(k+'3')?3:ts?.includes(k+'2')?2:ts?.includes(k)?1:0
  }

  function adapted(p){
    return p?.copyAlly&&echoRank(p,'ecoAdapt')?context.state.party.find(a=>a.id===p.copyAlly)?.cls:null
  }

  const talentOptionsLayer = delegate => p=>p.cls==='mistico'?['echoBond','echoBond2',...context.ecoKeys,...context.ECHO_PASSIVES]:delegate(p);

  const availableSkillsLayer = delegate => function(p){
    let own=delegate(p),a=ecoSource(p);
    if(!a)return p.cls==='mistico'?own.concat(ecoEnemyKeys(p)):own;
    let r=ecoRanks(p,a);
    return own.concat(delegate(a).filter(k=>r[k]||k.startsWith('familiar_')&&r.summon))
  };

  const skillDefinitionLayer = delegate => function(p,k){
    if(p.cls==='mistico'&&k==='link'&&echoRank(p,'ecoSelf')){
      let d=delegate(p,k).slice();
      d[4]+=p.ecoSelfUsed?' Alter ego agotado.':' Selecciónate para activar Alter ego.';
      return d
    }
    if(p.cls==='mistico'&&k==='imitate'&&p.imitationUsed){
      let d=delegate(p,k).slice();
      d[3]=3;
      return d
    }
    if(p.cls==='mistico'&&ecoEnemyKeys(p).includes(k)){
      let s=context.S[k].slice();
      s[2]=p.copyEnemy.range;
      return s
    }
    return ecoBorrow(p,k,()=>delegate(p,k))
  };

  const canUseLayer = delegate => function(p,k){
    if(p.cls==='mistico'){
      if(['link','imitate'].includes(k))return (0,context.personalUsable)(p)&&p.actions>0&&(0,context.rank)(p,k)>0&&p.fv>=(0,context.skillDef)(p,k)[3]&&(k!=='imitate'||!p.imitationUsed||echoRank(p,'ecoFake')&&!p.secondImitation)&&!(0,context.normBlocked)(p,k);
      if(ecoEnemyKeys(p).includes(k))return (0,context.personalUsable)(p)&&p.actions>0&&p.fv>=context.S[k][3];
    }
    return ecoBorrow(p,k,()=>delegate(p,k))
  };

  const targetLayer = delegate => function(p,k,x,y){
    if(p?.cls==='mistico'&&['link','imitate',...ecoEnemyKeys(p)].includes(k)){
      let t=(0,context.at)(x,y);
      return !!t&&(0,context.alive)(t)&&(0,context.canUseSkill)(p,k)&&(0,context.distance)(p,t)<=(0,context.skillDef)(p,k)[2]&&(k==='link'?context.state.party.includes(t)&&(t===p?echoRank(p,'ecoSelf')&&!p.ecoSelfUsed:t.cls!=='mistico'):context.state.enemies.includes(t)&&(k!=='imitate'||t.id!==p.firstImitation))
    }
    return ecoBorrow(p,k,()=>delegate(p,k,x,y))
  };

  const ultimateRestrictionLayer = delegate => function(p,k){
    // Vínculo e Imitar son técnicas propias de un rango, no definitivas prestadas.
    if(p?.cls==='mistico'&&['link','imitate'].includes(k))return delegate(p,k);
    if((p?.cls==='mistico'||context.ecoCtx?.p===p&&p)&&(0,context.maxSkill26)(k)===1)return false;
    return delegate(p,k)
  };
  return { echoSource, ecoSource, ecoRanks, ecoEnemyKeys, ecoRestore, ecoBorrow, echoRank, adapted, talentOptionsLayer, availableSkillsLayer, skillDefinitionLayer, canUseLayer, targetLayer, ultimateRestrictionLayer };
}
