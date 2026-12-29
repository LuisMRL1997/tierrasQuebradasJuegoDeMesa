// Resonancia innata: los impactos cargan cada fuente de manera independiente.
// Las marcas ofensivas evRes conservan su propio ciclo mientras se rediseñan las técnicas.
export function resonanceBurst(context, mastery, center, source, charges, label, extra=0, minRadius=1, excluded=null) {
    if(!charges||!source||context.state?.phase!=='battle')return false;
    const radius=Math.max(minRadius,Math.min(3,Math.ceil(charges/2)));
    const damage=charges+mastery(source)+extra;
    (0,context.log)(center.name+' · '+label+' ×'+charges+' (radio '+radius+').');
    for(const e of context.state.enemies.filter(e=>(0,context.alive)(e)&&e!==excluded&&(0,context.distance)(center,e)<=radius)){
      (0,context.evTick)(e,damage,label);
    }
    return true;
  }

export function chargeEnemyStructures(target, owner, rank) {
  for(const [id,effect] of Object.entries(target.evPrison||{})){
    effect.resonance=Math.min(Number.MAX_SAFE_INTEGER,(effect.resonance||0)+(rank(owner(id),'evChains')===2?2:1));
  }
  for(const [id,effect] of Object.entries(target.wither31||{})){
    if(rank(owner(id),'evWitherRes'))effect.resonance=Math.min(Number.MAX_SAFE_INTEGER,(effect.resonance||0)+1);
  }
  for(const effect of Object.values(target.evBind||{})){
    effect.resonance=Math.min(Number.MAX_SAFE_INTEGER,(effect.resonance||0)+1);
  }
}

export function createInnateResonance(context, mastery) {
  const alive = t => (0,context.alive)(t);
  const owner = id => (0,context.evOwner)(id);
  const add = (t,key) => { t[key]=Math.min(Number.MAX_SAFE_INTEGER,(t[key]||0)+1); };
  const take = (t,key) => {
    const n=t?.[key]||0;
    if(t)delete t[key];
    return n;
  };
  const burst=(...args)=>resonanceBurst(context,mastery,...args);
  function shieldBurst(t,s,broken=false) {
    const p=owner(s.owner);
    const rank=broken?(0,context.evRank)(p,'evBurst'):0;
    return burst(t,p,take(s,'resonance'),'Resonancia del escudo',
      rank?p.level+(rank===2?2:0):0,rank===2?2:1);
  }
  function releaseBroken(t,shield,armor) {
    if(shield)shieldBurst(t,shield,true);
    if(armor)burst(t,owner(armor.owner),take(armor,'resonance'),'Resonancia del refuerzo');
    if(t.evWall&&!alive(t))burst(t,owner(t.owner),take(t,'evWallResonance'),'Resonancia del muro');
  }
  function enemyDamageLayer(delegate) {
    return function(e,t,n,magic) {
      // La resolución de daño confirma que el impacto no fue esquivado ni evitado.
      if(!alive(t)||!alive(e)||n<=0||context.evPeriodic||context.wildPeriodic||context.state?.phase!=='battle')return delegate(e,t,n,magic);
      const old=context.evImpact, impact={target:t,hit:false};
      const shield=t.evShield, armor=t.evArmor;
      context.evImpact=impact;
      let v;
      try{v=delegate(e,t,n,magic);}
      finally{context.evImpact=old;}
      if(!impact.hit)return v;
      if(t.cls==='evocador'&&context.state.party.includes(t)&&alive(t))add(t,'evInnate');
      if(shield?.max>0){
        add(shield,'resonance');
      }
      if(armor?.max>0){
        add(armor,'resonance');
      }
      if(t.evWall){
        add(t,'evWallResonance');
      }
      releaseBroken(t,t.evShield!==shield?shield:null,t.evArmor!==armor?armor:null);
      return v;
    };
  }
  function releaseTurn(p) {
    if(!alive(p))return false;
    let released=burst(p,p,take(p,'evInnate'),'Resonancia innata');
    if(p.evShield)released=shieldBurst(p,p.evShield)||released;
    if(p.evArmor)released=burst(p,owner(p.evArmor.owner),take(p.evArmor,'resonance'),'Resonancia del refuerzo')||released;
    // Los muros no tienen turno propio: detonan al final del turno del creador.
    for(const wall of context.state.fam.filter(t=>t.evWall&&t.owner===p.id&&alive(t))){
      released=burst(wall,p,take(wall,'evWallResonance'),'Resonancia del muro')||released;
    }
    return released;
  }
  return {enemyDamageLayer,releaseTurn,releaseBroken};
}
