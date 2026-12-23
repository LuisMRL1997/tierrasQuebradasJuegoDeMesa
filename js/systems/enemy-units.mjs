// Ocupación, relaciones y creación de invocaciones enemigas.
export function createEnemyUnits(context) {
  const foes62=()=>context.state.enemies.filter(a=>(0,context.alive)(a)&&!a.plant61&&!a.stationary62);

  const party62=e=>[...context.state.party,...context.state.fam].filter(p=>(0,context.alive)(p)&&!p.burrow&&!(0,context.hidden29)(e,p)&&!(0,context.immune31)(p));

  const near62=(a,b,n)=>(0,context.distance)(a,b)<=n;

  function wounded61(e,range){
   return context.state.enemies.filter(a=>(0,context.alive)(a)&&!a.plant61&&a.hp<a.max&&(0,context.distance)(a,e)<=range).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
  }

  function herbalCell61(e){
   for(let x=e.x-1;x<=e.x+1;x++)for(let y=e.y-1;y<=e.y+1;y++)if(x>=0&&y>=0&&x<10&&y<10&&(0,context.free)(x,y))return {x,y}
  }

  const child63=(e,k)=>context.state.enemies.filter(a=>(0,context.alive)(a)&&a.owner57===e.id&&a.kind63===k);

  function spawn63(e,k){
   const c=herbalCell61(e);if(!c||context.state.enemies.length>=80)return false;
   const up=k==='demon'&&(0,context.trait62)(e,'Legión')===3;
   const hp=(k==='head'?2:3)+(up?2:0);
   const a={...c,id:'eMinion'+context.state.enemies.length,owner57:e.id,kind63:k,name:{head:'Cabeza de hidra',demon:'Demonio menor',bug:'Parásito'}[k],hp,max:hp,dmg:1+Number(up),range:k==='head'?3:1,armor:0,armorDur:0,maxFV:0,fv:0,agility:e.agility,maxActions:1,mobility50:2,stun:0,root:0,corrupt:0,aberration:true,magicalSummon:true};
   context.state.enemies.push(a);
   const i=context.state.timeline51?.findIndex(u=>u.id===e.id);
   if(i>=0&&k!=='bug')context.state.timeline51.splice(i+1+context.state.enemies.filter(q=>q.owner57===e.id&&q!==a).length,0,{id:a.id,ag:a.agility});
   (0,context.log)(e.name+' invoca '+a.name+'.');return true
  }

  function owner63(a){return context.state.enemies.find(e=>e.id===a.owner57&&(0,context.alive)(e))}

  function guard63(t){
   const e=t.pet57==='centinela'?owner63(t):t;
   return e&&(0,context.trait62)(e,'Guardián pétreo')&&child63(e,undefined).length?e.ai62.rank:0
  }

  function zone62(p){return foes62().some(e=>e.ai62?.zone&&Math.max(Math.abs(p.x-e.ai62.zone.x),Math.abs(p.y-e.ai62.zone.y))<=1)}

  return {
    foes62, party62, near62, wounded61,
    herbalCell61, child63, spawn63, owner63,
    guard63, zone62
  };
}
