export function createArcaneControl(context) {
  function slow27(p,t){
    let list=context.state.enemies.filter(e=>e.acSlow?.[p.id]);
    while(list.length>=1+Number((0,context.acR)(p,'acInertia')===2)){
      let e=list.shift();
      delete e.acSlow[p.id]
    }
    (t.acSlow??={})[p.id]=1+Number((0,context.acR)(p,'acInertia')>0);
  }
  function acShift(p,t,dx,dy,count,collision=0){
    if((0,context.evAnchor)(t)||(!dx&&!dy))return 0;
    let moved=0;
    for(let i=0;i<count&&(0,context.alive)(t);i++){
      let x=t.x+dx,y=t.y+dy;
      if(!(0,context.free)(x,y)){
        let other=(0,context.at)(x,y);
        if(collision){
          (0,context.presenceHit)(p,t,collision);
          if(other&&(0,context.normEnemy)(other)&&p.casting==='acCollision')(0,context.presenceHit)(p,other,collision);
          if((0,context.acR)(p,'acForce')===2&&!p.talTurn.acForce){
            p.talTurn.acForce=true;
            t.stun=Math.max(t.stun||0,1)
          }
        }
        break;
      }
      (0,context.enemyTravel)(t,{x,y},1);
      moved++
    }
    return moved
  }
  function acToward(t,c){
    return [Math.sign(c.x-t.x),Math.sign(c.y-t.y)]
  }
  function acCopies(p){
    return context.state.fam.filter(f=>f.acClone&&f.owner===p.id&&(0,context.alive)(f))
  }
  function acSpawnCopies(p,x,y,count,ubi=false){
    let cells=[{x,y},...Array.from({length:100},(_,i)=>({x:i%10,y:Math.floor(i/10)})).sort((a,b)=>(0,context.distance)(a,{x,y})-(0,context.distance)(b,{x,y}))];
    for(let c of cells){
      if(!count)break;
      if(!(0,context.free)(c.x,c.y))continue;
      (0,context.evSpawn)(p,c.x,c.y,{name:'Reflejo de '+p.name,icon:'✧',hp:1,max:1,dmg:0,move:0,acClone:true,acUbi:ubi,expires:context.state.round+(ubi?2:1)});
      count--
    }
  }
  const enemyMoveLayer = delegate => function(e){
    return Math.max(1,delegate(e)-Math.max(0,...Object.values(e.acSlow||{})))
  };
  const enemyRangeLayer = delegate => function(e){
    return Math.max(1,delegate(e)-Math.max(0,...Object.values(e.acSlow||{}))-Number((context.state.acZones||[]).some(z=>z.rangeCut&&(0,context.distance)(z,e)<=z.radius)))
  };
  const reachableLayer = delegate => function(p,max){
    if(!(0,context.normEnemy)(p)||!(context.state.acZones||[]).length)return delegate(p,max);
    let queue=[{x:p.x,y:p.y,d:0}],best=new Map([[p.x+','+p.y,0]]);
    while(queue.length){
      queue.sort((a,b)=>a.d-b.d);
      let a=queue.shift();
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        let x=a.x+dx,y=a.y+dy,k=x+','+y,d=a.d+((context.state.acZones||[]).some(z=>(0,context.distance)(z,{x,y})<=z.radius)?2:1);
        if((dx||dy)&&d<=max&&(0,context.free)(x,y)&&d<(best.get(k)??Infinity)){
          best.set(k,d);
          queue.push({x,y,d})
        }
      }
    }
    return [...best.entries()].filter(([k,d])=>d>0).map(([k,d])=>{
      let [x,y]=k.split(',').map(Number);
      return {x,y,d}
    })
  };
  function prepare51(e){
    if(e.acGravity){
      e.acGravity.x=e.x;
      e.acGravity.y=e.y;
    }
    if(e.acSheep){
      e.stun=Math.max(e.stun||0,1);
      if(--e.acSheep<=0)delete e.acSheep
    }
  }
  function enemyArcaneRound(){
    context.state.enemies.filter(context.alive).forEach(prepare51);
    return (0,context.enemyWildRound)()
  }
  const chooseEnemyLayer = delegate => function(e,targets){
    let r=(0,context.enemyRange)(e),cells=e.root?[]:(0,context.reachable)(e,(0,context.enemyMove)(e));
    return targets.find(t=>t.acClone&&((0,context.distance)(e,t)<=r||cells.some(c=>(0,context.distance)(c,t)<=r)))||delegate(e,targets)
  };
  return {
    slow27,
    acShift,
    acToward,
    acCopies,
    acSpawnCopies,
    enemyMoveLayer,
    enemyRangeLayer,
    reachableLayer,
    prepare51,
    enemyArcaneRound,
    chooseEnemyLayer
  };
}
