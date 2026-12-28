export function createArcaneTurns(context) {
  function beginArcaneTurn(next, p){
    if(!(0,context.alive)(p))return;
    delete p.acHasteMove;
    p.acUsed={};
    if(p.cls==='arcanista')delete p.acHungerUsed;
    if(p.acForceBuff&&--p.acForceBuff.turns<=0)delete p.acForceBuff;
    if(p.id?.startsWith('p')&&(0,context.alive)(p)&&context.state?.party?.some(a=>a.cls==='arcanista'&&(0,context.rank)(a,'acTimeRewind')>0)){
      p.acPrevState={x:p.x,y:p.y,hp:p.hp,fv:p.fv};
    }
    p.acTravel=0;
    p.acAmbush=false;
    context.acAlly=null;
    context.acOmni=null;
    if(p.acVamp&&--p.acVamp.turns<=0)delete p.acVamp;
    for(let f of (0,context.acCopies)(p))if(f.expires<=context.state.round||!f.acUbi)f.hp=0;
    context.state.acZones=(context.state.acZones||[]).filter(z=>z.expires>context.state.round);
    next(p);
    if(p.acHaste){
      p.actions+=p.acHaste.actions;
      p.acHasteMove=p.acHaste.move;
      delete p.acHaste
    }
    if(p.cls==='arcanista'&&!p.acStarted){
      p.acStarted=true;
      if((0,context.acR)(p,'acChance'))p.attacks=2;
      if((0,context.acR)(p,'acChance')===2)p.acFirstCrit=true
    }
  }
  function resetArcaneEncounter(){
    context.state.acZones=[];
    for(let p of context.state.party)for(let k of Object.keys(p))if(k.startsWith('ac'))delete p[k];
    context.acOmni=null;
  }
  function endArcaneTurn(next){
    context.acOmni=null;
    return next()
  }
  return {
    beginArcaneTurn,
    resetArcaneEncounter,
    endArcaneTurn
  };
}
