// Éter: cadáveres, esqueletos, muros y posesión.
export function createEtherNecromancy(context) {
  function evSkeletons(p){
    return context.state.fam.filter(f=>f.evSkeleton&&f.owner===p.id&&(0,context.alive)(f))
  }
  function evMap(t,k){
    return t[k]??={}
  }
  function evCorpse(k,x,y){
    let a=k==='evraise'?context.state.enemies:context.state.party;
    return a.find(t=>!(0,context.alive)(t)&&t.x===x&&t.y===y&&!t.fallen31&&!t.evCorpseUsed&&!t.distFormer&&!t.distHostile)
  }
  function evWallCells(x,y){
    return [-1,0,1].map(n=>({x:x+(context.evWallAxis==='h'?n:0),y:y+(context.evWallAxis==='v'?n:0)}));
  }
  function evSpawn(p,x,y,props){
    let id=(0,context.distId)('fev'+p.id+'_');
    let f={id,owner:p.id,x,y,manual:true,magicalSummon:true,armor:0,range:1,move:2,acted:false,moved:false,...props};
    context.state.fam.push(f);
    return f;
  }
  function evPossessedTurn(e){
    let q=e.evPossess;
    if(!q)return false;
    delete e.evPossess;
    let p=(0,context.evOwner)(q.owner);
    if(!(0,context.alive)(p))return false;
    let targets=context.state.enemies.filter(t=>(0,context.alive)(t)&&t!==e),t=targets.find(t=>t.id===q.target)||targets.sort((a,b)=>(0,context.distance)(e,a)-(0,context.distance)(e,b))[0];
    if(!t)return true;
    if(!e.root&&!(0,context.evImmobile)(e)&&q.destination!=='stay'){
      let cells=(0,context.reachable)(e,(0,context.enemyMove)(e)),c=q.destination&&q.destination!=='auto'?cells.find(a=>a.x+','+a.y===q.destination):(0,context.distance)(e,t)>(0,context.enemyRange)(e)?cells.sort((a,b)=>(0,context.distance)(a,t)-(0,context.distance)(b,t))[0]:null;
      if(c&&(q.destination&&q.destination!=='auto'||(0,context.distance)(c,t)<(0,context.distance)(e,t))){
        (0,context.enemyTravel)(e,c);
      }
    }
    if(e.root)e.root--;
    if((0,context.alive)(e)&&(0,context.distance)(e,t)<=(0,context.enemyRange)(e)){
      let magic=!!q.magic&&(0,context.normEnemyCast)(e);
      if((0,context.alive)(e)&&(!e.disarmed26||magic)){
        context.evAttackShieldOwner=t.evShield?.owner;
        let v=(0,context.normEnemyDamage)(e,t,Math.max(0,(0,context.attack57)(e,magic)+(magic?Math.floor((e.cunning||0)/2)+(e.spell53||0):0)-(e.corrupt||0)-(0,context.calmValue)(e)-(0,context.enemyAirWeak)(e)-(e.evChill?.damage||0)-(0,context.fearCut)(e)),magic);
        (0,context.log)(e.name+' poseído golpea a '+t.name+' por '+v+'.');
        (0,context.evOffense)(e,t);
        context.evAttackShieldOwner=null;
      }
    }
    return true;
  }
  const evAutoLayer = delegate => function(p){
    if(p?.cls==='evocador'){
      for(const f of evSkeletons(p))(0,context.distAuto)(p,f);
      return;
    }
    return delegate(p);
  };
  const evMainLayer = delegate => function(p,game=context.state){
    return delegate(p,game).filter(f=>!f.evWall&&!f.evSkeleton)
  };
  return {
    evSkeletons,
    evMap,
    evCorpse,
    evWallCells,
    evSpawn,
    evPossessedTurn,
    evAutoLayer,
    evMainLayer
  };
}
