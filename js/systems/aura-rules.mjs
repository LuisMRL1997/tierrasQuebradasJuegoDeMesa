// Reglas de combate extraídas sin alterar sus claves ni su orden histórico.
export function createAuraRules(context) {
  function usesAura(p){
    return p.cls==='barbaro'||p.cls==='encantador'
  }
  function collect36(p){
    if(!(0,context.alive)(p)||p.cls!=='encantador'||context.state.phase!=='battle')return;
    const stones=3*(0,context.echoRank)(p,'enCollector');
    if(!stones)return;
    p.inventory??={};
    p.inventory.stone=(p.inventory.stone||0)+stones;
    (0,context.log)(p.name+' · Recolector deposita '+stones+' piedras. Total: '+p.inventory.stone+'.')
  }
  const allowAuraSkill = function(p,k){
    if(p&&(0,context.usesAura)(p)&&(0,context.skillPool)(p).includes(k)){
      if((p.auraSpent&&!(0,context.free37)(p,k))||(!p.empower&&(0,context.skillDef)(p,k)[3]>p.fv))return false;
    }
    return (0,context.auraUse)(p,k)
  };
  function powerAttack(p,k){
    return p?.cls==='barbaro'&&(0,context.hasTalent)(p,'baPower3')&&(k==='hit'||k==='throwConj'||Object.hasOwn(context.THROW_SKILLS,k))
  }
  function powerProgress(p,k){
    (0,context.chargeFocus)(p,k);
    if(!(0,context.powerAttack)(p,k))return;
    const turn=p.talTurn??={};
    if(turn.powerCount>=3)return;
    turn.powerCount=(turn.powerCount||0)+1;
    if(turn.powerCount===3){
      (0,context.grantPhysical)(p);
      (0,context.log)(p.name+' · Potencia física: una acción física.')
    }
  }
  function geniusFree(p,k){
    if(k==='enImprove'&&p.hot45===2)return false;
    return p.cls==='encantador'&&(0,context.hasTalent)(p,'enGenius3')&&!p.geniusUsed&&(0,context.skillPool)(p).includes(k)
  }
  function auraContext(x,fn){
    const prev=context.auraLoading;
    context.auraLoading=x;
    try{
      return fn(x)
    }finally{
      context.auraLoading=prev
    }
  }
  function syncPartyAura(){
    if(context.state?.phase!=='battle')return;
    const lost=context.state.party.filter(a=>a.cls==='barbaro'&&(!(0,context.alive)(a)||a.auraSpent)&&!a.baInactive&&a.talents?.some(k=>context.partyAuraKeys.includes(k)));
    for(const a of context.state.party)if(a.baInactive&&(0,context.alive)(a)&&!a.auraSpent)delete a.baInactive;
    if(!lost.length)return;
    for(const a of lost){
      a.baInactive=true;
      (0,context.log)(a.name+' deja de proyectar sus auras.')
    }
    for(const p of context.state.party){
      const n=lost.reduce((sum,a)=>sum+(0,context.auraValue)(a,p,1),0);
      const st=(0,context.getStats)(p);
      p.saves=Math.min(p.saves,st.saves);
      p.hp=Math.min(p.hp,st.hp);
      p.fv=Math.min(p.fv,st.fv);
      if(n){
        const ag=(0,context.effectiveAttr)(p,1);
        p.actions=Math.max(0,p.actions-(Math.floor((ag+n)/7)-Math.floor(ag/7)));
      }
    }
  }
  const checkPartyAura = function(){
    (0,context.syncPartyAura)();
    return (0,context.baCheck)()
  };
  function presenceHit(p,t,n,ignore=0){
    return (0,context.battleHit)(p,t,n+(0,context.battlePresence)(p)+(0,context.takeCry)(p),ignore)
  }
  return {
  usesAura,
  collect36,
  allowAuraSkill,
  powerAttack,
  powerProgress,
  geniusFree,
  auraContext,
  syncPartyAura,
  checkPartyAura,
  presenceHit
 };
}
