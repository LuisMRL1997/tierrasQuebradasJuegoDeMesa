// Reglas extraídas del motor histórico. Las dependencias se reciben de la sesión vigente.

export function findReachable(context, p, max){
  return searchReachable(context,p,max,false);
}

export function findMovePath(context, p, max, destination) {
  return searchReachable(context,p,max,true).find(cell => cell.x === destination.x && cell.y === destination.y)?.path ?? [];
}

function searchReachable(context, p, max, trace){
  const {
    havens31, zoneReach31, free
  } = context;
  if(p.id?.startsWith('e')&&havens31().length)return zoneReach31(p,max);
  let q=[{x:p.x,y:p.y,d:0}],seen=new Set([p.x+','+p.y]),r=[];
  while(q.length){
    let a=q.shift();
    if(a.d===max)continue;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      let x=a.x+dx,y=a.y+dy,k=x+','+y;
      if((dx||dy)&&!seen.has(k)&&free(x,y)){
        seen.add(k);
        let b={x,y,d:a.d+1};
        if(trace)b.path=[...(a.path??[]),{x,y}];
        q.push(b);
        r.push(b)
      }
    }
  }
  return r
}

export function findZoneReach(context, p, max){
  const {
    zone31, free
  } = context;
  const start={x:p.x,y:p.y,d:0,inside:!!zone31(p)},seen=new Set(),cells=new Map(),q=[start];
  while(q.length){
    const a=q.shift();
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const x=a.x+dx,y=a.y+dy;
      if(!(dx||dy)||!free(x,y))continue;
      const inside=a.inside||!!zone31({x,y}),d=a.d+1,id=x+','+y,key=id+':'+inside;
      if(d+Number(inside)>max||seen.has(key))continue;
      seen.add(key);
      q.push({x,y,d,inside});
      if(!cells.has(id))cells.set(id,{x,y,d})
    }
  }
  return [...cells.values()]
}

export function findAttachedRoutes(context, p, max, other, drag){
  const {
    free, distance
  } = context;
  const q=[{x:p.x,y:p.y,d:0,path:[]}],seen=new Set([p.x+','+p.y]);
  for(const u of q){
    if(u.d>=max)continue;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const x=u.x+dx,y=u.y+dy,key=x+','+y;
      if(seen.has(key)||!free(x,y)||(!drag&&distance({x,y},other)!==1))continue;
      seen.add(key);
      q.push({x,y,d:u.d+1,path:[...u.path,{x,y}]})
    }
  }
  return q.slice(1)
}

export function createBoardQueries(getState) {
  const alive=p=>!!p&&p.hp>0;
  const allUnits=()=>{
    const state=getState();
    return [...state.party,...state.enemies,...state.fam].filter(t=>alive(t)&&!t.burrow)
  };
  const current=()=>{
    const state=getState();
    return state.party.find(p=>p.id===state.order[state.active])
  };
  const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
  const wall=(x,y)=>getState().walls.some(w=>w.x===x&&w.y===y);
  const at=(x,y)=>allUnits().find(p=>p.x===x&&p.y===y);
  const free=(x,y)=>x>=0&&x<10&&y>=0&&y<10&&!wall(x,y)&&!at(x,y);
  return {alive,allUnits,current,distance,wall,at,free};
}

export function travelEnemy(context,t,q,steps=q.d??context.distance(t,q)){
 const {bound38,distance,state,route32,trigger32,alive,woundTick}=context;
if(bound38(t).some(a=>distance(a,q)!==1))return;
 if(state.mines32?.length&&t.id?.startsWith('e')){
  const path=route32(t,q,steps);
  for(const cell of path){
   t.x=cell.x;t.y=cell.y;trigger32(t);if(!alive(t))return
  }
 }
 t.x=q.x;t.y=q.y;
 if(t.bleedTurns>0&&steps)woundTick(t,steps,'Hemorragia')
}
