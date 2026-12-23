module.exports = function equivalenciaApoyoEnemigo64() {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const original=Math.random, rolls=[], trace=[];
 let seed=1964;
 Math.random=()=>{seed=seed*16807%2147483647;const v=seed/2147483647;rolls.push(v);return v};
 const capture=(label,value)=>trace.push([label,value,structuredClone(state)]);
 try{
  draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,
   weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
  start();newEncounter();
  state.enemies=[];state.walls=[];
  const p=state.party[0];
  Object.assign(p,{hp:200,x:1,y:1,armor:1,armorDur:10,saves:0,shield:0});
  function enemy(cls,role,x,y){
   const e={id:'e'+state.enemies.length,x,y,...profile50(role,cls),aberration:true};
   generate52(e,15);state.enemies.push(e);return e;
  }
  const b=enemy('barbaro','duelista',2,1),a=enemy('arcanista','zahori',5,4),
   h=enemy('encantador','auxiliar',5,5),r=enemy('aruspice','devastador',3,1),
   m=enemy('conjurador','auxiliar',7,7);
  init57();order51();
  capture('initiative',aura57());
  b.fv=0;capture('exhaustion',aura57());b.fv=5;capture('still exhausted',aura57());
  start57(a);capture('stars');
  for(let i=0;i<3;i++){start57(h);capture('enchant '+i)}
  r.hp=Math.floor(r.max/2);start57(r);capture('radiance',bonus61(r));
  impact61(r,p,'scratch',3);capture('impact');
  capture('hit',hit62(b,p,3,false,true));
  after62(b,p,1);capture('after');
  for(let i=0;i<3;i++){crystal62(p);capture('crystal '+i)}
  m.fv=30;
  for(const kind of ['demon','head','bug'])capture(kind,spawn63(m,kind));
  m.fv=0;start63(m);capture('summon upkeep');
  h.ai62.mine={x:p.x,y:p.y,trigger:1,radius:1,power:1};mine62(p);capture('mine');
  h.device62={ammo:1,power:2};h.x=2;h.y=2;device62(h);capture('device');
  step62(p,h,true,1);capture('step');
  b.critEvery44=2;b.progress44=0;
  capture('critical 1',critical52(b,3));capture('critical 2',critical52(b,3));
  assert.ok(trace.length>=20);
  const digest=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
  assert.deepEqual({entries:trace.length,randomCalls:rolls.length,stateHash:digest(trace),randomHash:digest(rolls)},{
   entries:23,randomCalls:97,
   stateHash:'43d77758484d6763f9e3169cee003628fce615e261a9a230eea15debf4bf0739',
   randomHash:'ceb314b06278c401d8b07355433fc4ad49e6cf0726bb1610578f8372e502d8d7'
  });
  console.log('Fase 6.4: 23 estados y 97 tiradas de apoyo enemigo idénticos a 6.3 OK');
 }finally{Math.random=original}
}
