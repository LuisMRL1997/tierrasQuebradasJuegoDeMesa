export function createEchoImitation(context) {
  function ready29(p){
    return p?.cls==='mistico'&&['ecoHide','ecoFriends','ecoParasite','ecoReturn','ecoReturn2','ecoReturn3'].every(k=>(0,context.hasTalent)(p,k))
  }

  function swap29(p){
    return !!(p?.copyEnemy&&(0,context.alive)(p)&&(0,context.hasTalent)(p,'ecoSwap')&&ready29(p))
  }

  function maskOwner29(t){
    return context.state.party.find(m=>swap29(m)&&m.copyEnemy.id===t.id)
  }

  function face29(t){
    if(swap29(t))return context.state.enemies.find(e=>e.id===t.copyEnemy.id)||t;
    return t.id.startsWith('e')&&(0,context.alive)(t)?maskOwner29(t)||t:t
  }

  function hidden29(e,p){
    if(p.copyEnemy)return p.copyEnemy.id===e.id?!!(0,context.echoRank)(p,'ecoHide'):!!(0,context.echoRank)(p,'ecoFriends');
    return !!(p.ecoAfter29&&p.ecoAfter29.round===context.state.round&&p.ecoAfter29.id!==e.id&&(0,context.echoRank)(p,'ecoFriends')===2)
  }

  const enemyTargetLayer = delegate => (e,targets)=>delegate(e,targets.filter(t=>!(t.copyEnemy?.id===e.id&&(0,context.echoRank)(t,'ecoHide'))));
  return { ready29, swap29, maskOwner29, face29, hidden29, enemyTargetLayer };
}
