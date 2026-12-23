module.exports = function actionPipelineEquivalence() {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const original=Math.random, rolls=[], trace=[], saves=[];
 let seed=1967;
 Math.random=()=>{
  seed=seed*16807%2147483647;
  const value=seed/2147483647;
  rolls.push(value);
  return value;
 };
 render=()=>{};
 save=()=>{saves.push(structuredClone(state));return true};
 function fixture(cls,learned,talents){
  const p={id:'p0',name:'Ada',cls,attrs:[5,5,5,5,5,5,5,5,5,5],level:10,
   hp:20,fv:12,actions:8,attacks:0,weapon:0,armor:0,armorDur:0,
   gear:{armor:1,relics:[]},offhand:'none',talents,learned,
   inventory:{stone:2,knife:2,gel:2},conjured:{conjknives:[3]},used:{},talTurn:{},pain:{},
   saves:0,x:1,y:1,relicBattle:{},relicTurn:{}};
  const enemy={id:'e0',name:'Objetivo',hp:100,max:100,range:1,x:2,y:1,armor:0};
  const other={id:'e1',name:'Segundo',hp:100,max:100,range:1,x:4,y:3,armor:0};
  state={party:[p],order:['p0'],active:0,phase:'battle',practice:true,enemies:[enemy,other],
   fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory:[],
   progressionVersion:1,traits:[],items:{gel:2}};
  return {p,enemy,other};
 }
 function step(p,key,x,y,execute=false){
  selected=key;
  const available=canUseSkill(p,key), definition=skillDef(p,key);
  const target=valid(p,key,x,y);
  trace.push(['before',key,available,definition,target,structuredClone(state)]);
  if(execute){
   assert.ok(target,'Debe ser válido: '+key);
   act(x,y);
   trace.push(['after',key,selected,structuredClone(state)]);
  }
 }
 try{
  {
   const {p,enemy}=fixture('barbaro',{charge:1,baShock:1,prepare:1,shout:1},['baIra']);
   step(p,'hit',8,8);
   step(p,'hit',enemy.x,enemy.y,true);
   step(p,'throwKnife',enemy.x,enemy.y,true);
   step(p,'throwConj',enemy.x,enemy.y,true);
   step(p,'collectStones',p.x,p.y,true);
   step(p,'gel',enemy.x,enemy.y,true);
   step(p,'repair',p.x,p.y,true);
   p.fv=0;step(p,'rest',p.x,p.y,true);
   p.disarm62=true;step(p,'hit',enemy.x,enemy.y);
   delete p.disarm62;p.mute62=true;step(p,'baShock',enemy.x,enemy.y);
  }
  {
   const {p}=fixture('conjurador',{summon:1,waterlash:1,surf:1,dig:1},['water','earth']);
   step(p,'surf',2,3);
   step(p,'surf',2,1,true);
   step(p,'dig',p.x,p.y,true);
   assert.ok(p.burrow);
   step(p,'emerge',2,2);
   p.burrow.ready=true;step(p,'emerge',2,2,true);
  }
  {
   const {p,enemy}=fixture('arcanista',{acGather:1,acCarve:1},['acDestiny']);
   step(p,'acGather',p.x,p.y);
   step(p,'acCarve',enemy.x,enemy.y);
   step(p,'move',0,1,true);
  }
  {
   const {p,enemy}=fixture('conjurador',{summon:1,fireball:2},['fire']);
   p.fv=0;step(p,'fireball',enemy.x,enemy.y,true);
  }
  const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const result={entries:trace.length,randomCalls:rolls.length,stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(saves)};
  assert.deepEqual(result,{
   entries:31,randomCalls:2,
   stateHash:'c4661a54e97c27009a100bcf09b3c014873930b25088dbb4482d04ddff20ec06',
   randomHash:'bb843bbdd7070580483e4a1807bd229c404e1aaa819bd368d1db44dc5f34010b',
   saveHash:'b6b063158c065ba8ea1f721019e29812e92bc3ba377552869fc2c13c05c8615d'
  });
  console.log('Fase 6.7: 31 entradas, 2 tiradas y guardados de acciones idénticos a 6.6 OK');
 }finally{Math.random=original}
};
