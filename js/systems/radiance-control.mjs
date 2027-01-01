// Radiancia: reglas históricas, con dependencias de la campaña vigente.
export function createRadianceControl(context) {
  function furyTurn(e){
    if(e.disarmed26){
      e.fury=false;
      return
    }
    let t=context.state.enemies.filter(a=>a!==e&&(0,context.alive)(a)).sort((a,b)=>(0,context.distance)(a,e)-(0,context.distance)(b,e))[0];
    if(!t){
      e.fury=false;
      (0,context.log)(e.name+' pierde su ataque por Furia: no tiene aliados.');
      return
    }
    if((0,context.distance)(e,t)>(0,context.enemyRange)(e)&&!e.root&&!(0,context.evImmobile)(e)){
      let r=(0,context.reachable)(e,(0,context.enemyMove)(e)).sort((a,b)=>(0,context.distance)(a,t)-(0,context.distance)(b,t))[0];
      if(r&&(0,context.distance)(r,t)<(0,context.distance)(e,t)){
        (0,context.enemyTravel)(e,r)
      }
    }
    if(e.root)e.root--;
    if((0,context.alive)(e)&&(0,context.distance)(e,t)<=(0,context.enemyRange)(e)){
      context.evAttackShieldOwner=t.evShield?.owner;
      let v=(0,context.damage)(t,(0,context.critical52)(e,Math.max(0,(0,context.attack57)(e)-(e.corrupt||0)-(0,context.calmValue)(e)-(0,context.enemyAirWeak)(e)-(0,context.distDamageCut)(e)-(e.evChill?.damage||0)-(0,context.fearCut)(e))));
      e.fury=false;
      if(e.cjCurse){
        e.corrupt=0;
        e.cjCurse=false
      }else if(e.corrupt)e.corrupt--;
      (0,context.log)(e.name+' ataca a su aliado '+t.name+' por '+v+' bajo Furia.');
      (0,context.evOffense)(e,t);
      context.evAttackShieldOwner=null
    }else (0,context.log)(e.name+' busca a un aliado para atacarlo bajo Furia.');
  }
  function pullVines(p,t){
    const length=(0,context.distance)(p,t);
    if(length<=1)return;
    const pinned=u=>u.root||u.stationary||(0,context.evAnchor)(u)||(0,context.evImmobile)(u);
    const steps=length-1, left=pinned(p)?0:pinned(t)?steps:Math.ceil(steps/2),right=pinned(t)?0:steps-left;
    const path=Array.from({length:length+1},(_,i)=>({x:Math.round(p.x+(t.x-p.x)*i/length),y:Math.round(p.y+(t.y-p.y)*i/length)}));
    function walk(u,start,dir,count){
      for(let i=1;i<=count;i++){
        const q=path[start+dir*i];
        if(!(0,context.free)(q.x,q.y))break;
        if(u.id.startsWith("e")){
          (0,context.enemyTravel)(u,q,1);
          if(!(0,context.alive)(u))break
        }else{
          u.x=q.x;
          u.y=q.y;
          (0,context.bleed61)(u,1);
          if(!(0,context.alive)(u))break
        }
      }
    }
    walk(p,0,1,left);
    walk(t,length,-1,right)
  }
  function igniteVines(p,t){
    let r=(0,context.talRank)(p,'burnBriar');
    if(!r||!(0,context.alive)(t)||!t.bindingVines?.[p.id])return;
    let burns=t.briarFire??={},first=!burns[p.id];
    burns[p.id]={turns:r>=3?3:2,power:p.level};
    if(r===1)delete t.bindingVines[p.id];
    if(first)(0,context.woundTick)(t,p.level,'Zarza ardiente');else (0,context.log)(t.name+' · Zarza ardiente renovada.')
  }
  return {
    furyTurn,
    pullVines,
    igniteVines
  };
}
