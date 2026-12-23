module.exports = function relicCombatEquivalence() {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const original=Math.random, rolls=[], trace=[], saves=[];
 let seed=1966;
 Math.random=()=>{
  seed=seed*16807%2147483647;
  const value=seed/2147483647;
  rolls.push(value);
  return value;
 };
 render=()=>{};
 save=()=>{saves.push(structuredClone(state));return true};
 const capture=(label,value)=>trace.push([label,value,structuredClone(state)]);
 function fixture(keys,cls='barbaro'){
  const p={id:'p0',name:'Ada',cls,attrs:[5,5,5,5,5,5,5,5,5,5],level:10,
   hp:6,fv:12,actions:4,attacks:0,weapon:0,armor:0,armorDur:0,
   gear:{armor:0,relics:[]},offhand:'none',talents:[],learned:{charge:1,baShock:1,shout:1,prepare:1,acGather:1},
   inventory:{stone:2,knife:2},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,relicBattle:{},relicTurn:{}};
  const items=keys.map((key,i)=>({id:'relic-'+i,key}));
  p.gear.relics=items.map(r=>r.id);
  const target={id:'e0',name:'Objetivo',hp:100,max:100,range:1,x:2,y:1,armor:0};
  const other={id:'e1',name:'Segundo',hp:100,max:100,range:1,x:1,y:2,armor:0};
  state={party:[p],order:['p0'],active:0,phase:'battle',practice:true,enemies:[target,other],
   fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory:items,progressionVersion:1,traits:[]};
  return {p,target,other};
 }
 try{
  {
   const {p,target}=fixture(['starFragment','crackedHourglass','destinyFeather','silentEye','boneDagger','raiderClaw']);
   emitRelicEvent('start_turn',{p});
   capture('start turn');
   selected='hit';act(8,8);capture('invalid attack');
   assert(valid(p,'hit',target.x,target.y));act(target.x,target.y);capture('first hit');
   assert(p.relicBattle.firstAttack);
   selected='throwStone';assert(valid(p,selected,target.x,target.y));act(target.x,target.y);capture('throw');
   p.actions=0;selected='move';assert(valid(p,selected,2,2));act(2,2);capture('free move');
  }
  {
   const {p,target}=fixture(['heart','heartShadow','persistenceRing','serenityStone','beggarCore']);
   p.hp=Math.floor(getStats(p).hp/2)+1;p.fv=0;
   capture('enemy damage',normEnemyDamage(target,p,2,false));
   capture('rest',restAction());
   selected='relicDrain';assert(valid(p,selected,target.x,target.y));act(target.x,target.y);capture('drain');
   p.hp=1;capture('lethal',damage(p,20));assert.equal(p.hp,1);
   capture('second lethal',damage(p,20));assert.equal(p.hp,0);
  }
  {
   const {p,target}=fixture(['destinyFeather','silentEye','duelistBracer'],'arcanista');
   p.casting='acCarve';
   capture('arcane hit',acHit(p,target,2,{melee:true}));
   target.hp=1;
   capture('arcane defeat',acHit(p,target,10,{forced:true}));
   capture('final');
  }
  const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const result={entries:trace.length,randomCalls:rolls.length,stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(saves)};
  assert.deepEqual(result,{
   entries:13,randomCalls:1,
   stateHash:'48ef1be6f34fb4faeb828b9a1dfdfaeba3d3e3751368cbd4c021f1e86b03e14e',
   randomHash:'2ed5490c2dfefb14078370b27b14f09ff35b8152b6a4582cf999b6ae7c9a3519',
   saveHash:'844d00ca5f03461083a701c18b93cc55b993fc83b06882755d7e4e4c2bf3e74c'
  });
  console.log('Fase 6.6: 13 estados, 1 tirada y guardados de reliquias idénticos a 6.5 OK');
 }finally{Math.random=original}
};
