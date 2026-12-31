// Éter: Senda espectral, movimiento y Materialización.
export function createEtherSpectral(context) {
  function freePath(p,k){
    return k==='evpath'&&(0,context.evRank)(p,'evApparition')===2&&!p.evCombatUsed?.evpath
  }
  function grantPath(p,t,initial=false){
    t.evPath={owner:p.id,bonus:1+Number((0,context.evRank)(p,'evTransit')>0)+Number((0,context.evRank)(p,'evTransit')>=3),waiting:initial||p!==t,
   power:2+(0,context.area58)(p),level:p.level,chill:(0,context.evRank)(p,'evFrost'),fear:(0,context.evRank)(p,'evFear'),material:(0,context.evRank)(p,'evMaterial')};
    (0,context.log)(t.name+' · '+(initial?'Aparición':'Senda espectral')+' activa.')
  }
  function spectralStart(){
    for(let p of context.state.party){
      delete p.spMarks;
      if((0,context.alive)(p)&&(0,context.evRank)(p,'evApparition'))grantPath(p,p,true)
    }
  }
  function spectralMove(p,x,y){
    let path=p.evPath;
    if(!path)return;
    delete p.evPath;
    let owner=(0,context.evOwner)(path.owner)||p,steps=(0,context.distance)(p,{x,y}),seen=new Set();
    for(let i=1;i<steps;i++){
      let t=(0,context.at)(Math.round(p.x+(x-p.x)*i/steps),Math.round(p.y+(y-p.y)*i/steps));
      if(!t||!context.state.enemies.includes(t)||seen.has(t))continue;
      seen.add(t);
      let v=(0,context.presenceHit)(p,t,path.power??(2+(0,context.area58)(owner)));
      (0,context.log)(p.name+' atraviesa a '+t.name+' · '+v+' de daño.');
      if(!(0,context.alive)(t))continue;
      if(path.chill)(0,context.evMist)(owner,t,path.chill);
      if(path.fear){
        t.spFearHit=path.fear>=3?2:true;
        if(path.fear>=2)t.spFearMove=true
      }
      if(path.material&&!t.spSpent)(p.spMarks??={})[t.id]=path.material>=2?3+path.level+2*Number(path.material>=3):3
    }
  }
  function spectralStrike(p,t,k){
    if(!t||t.spSpent||!p.spMarks?.[t.id])return 0;
    let b=p.spMarks[t.id];
    t.spSpent=true;
    for(let a of context.state.party)if(a.spMarks)delete a.spMarks[t.id];
    (0,context.log)(p.name+' · Materialización +'+b+' contra '+t.name+'.');
    return b
  }
  function fearCut(e){
    if(!e.spFearHit)return 0;
    const penalty=Number(e.spFearHit);
    delete e.spFearHit;
    return penalty
  }
  function breaksPath(p,k,x,y){
    if(k==='move'||k==='evpath')return false;
    if(['hit','charge','bird','jet','teleport','acUbiSwap','acStar','echoBlow','echoCast','throwConj','evwave','evrain','roar','chrono','vortex','airblast','airzone','geyser','tidal','quake','corona','bloodcorrupt','acChrono','acHyper','acHole','acOmni','acZone','acVoid','demonsacrifice','dragonbreath','windcopy','gel'].includes(k)||Object.hasOwn(context.THROW_SKILLS,k))return true;
    if(k==='acTeleport')return (0,context.acTarget)(p)===p;
    let t=(0,context.at)(x,y);
    return !!t&&context.state.enemies.includes(t)&&!['famMove','famHit','headHit','headLash'].includes(k)
  }
  const evMoveEnemyLayer = delegate => function(e){
    const movement=delegate(e);
    const chill=e.evChill?.move||0;
    if(!Object.keys(e.evBind||{}).length)
      return Math.max(e.spFearMove?0:1,movement-chill);
    return Math.max(e.spFearMove||movement<=0?0:1,movement-chill-2)
  };
  const evReachLayer = delegate => function(p,max){
    if(p?.evPath&&p.id.startsWith('p')){
      let a=[];
      for(let x=0;x<10;x++)for(let y=0;y<10;y++)if((0,context.free)(x,y)&&(0,context.distance)(p,{x,y})<=max)a.push({x,y,d:(0,context.distance)(p,{x,y})});
      return a;
    }
    return delegate(p,max);
  };
  const evActLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected,path=p?.evPath,move=path&&k==='move'&&(0,context.valid)(p,k,x,y);
    let r=delegate(x,y);
    if(move){
      delete p.evPath;
      (0,context.save)();
      (0,context.render)();
    }
    return r;
  };
  const spActionLayer = delegate => function(x,y){
    let p=(0,context.current)(),k=context.selected;
    if(p?.evPath&&(0,context.valid)(p,k,x,y)&&breaksPath(p,k,x,y))delete p.evPath;
    return delegate(x,y)
  };
  return {
    evMoveEnemyLayer,
    evReachLayer,
    evActLayer,
    freePath,
    grantPath,
    spectralStart,
    spectralMove,
    spectralStrike,
    fearCut,
    breaksPath,
    spActionLayer
  };
}
