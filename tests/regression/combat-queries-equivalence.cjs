module.exports=function combatQueriesEquivalence(){
 const assert=require('node:assert/strict'),crypto=require('node:crypto');
 const entries=[],rolls=[];
 const original=Math.random;
 Math.random=()=>{rolls.push(0.5);return 0.5};
 try{
  for(const cls of Object.keys(C)){
   const choices=cls==='conjurador'?[['fire'],['water','earth'],['fire','air','water','tempestSpec']]:[[]];
   for(const talents of choices){
    const p={id:'p0',name:'Ada',cls,level:10,attrs:[6,5,5,5,5,5,5,5,5,5],
     weapon:defaultWeapon({cls}),gear:{armor:1,relics:[]},offhand:'none',talents:[...talents],
     learned:{},hp:20,fv:12,actions:3,attacks:0,saves:0,armor:0,armorDur:0,
     used:{},talTurn:{},pain:{},inventory:{stone:2,knife:2,gel:2},conjured:{},
     relicBattle:{},relicTurn:{},x:1,y:1};
    const q={...structuredClone(p),id:'p1',x:3,y:2};
    const e={id:'e0',name:'Objetivo',hp:30,max:30,range:2,mobility50:2,x:5,y:2,armor:0};
    state={party:[p,q],enemies:[e],fam:[],walls:[{x:2,y:1},{x:4,y:2}],phase:'battle',
     order:['p0','p1','e0'],active:0,stage:0,round:1,traits:[],log:[],airZones:[],geysers:[],
     relicInventory:[],progressionVersion:1,items:{gel:2},stock:{armor:[0,1]}};
    for(const k of skillPool(p))if(S[k])p.learned[k]=Math.min(3,maxSkill26(k));
    for(const scenario of ['normal','root','subtle','path','burrow','slow','exhausted']){
     delete p.subtle;delete p.evPath;delete p.burrow;delete e.root;delete e.surfSlow;delete e.airDaze;
     p.fv=12;p.actions=3;
     if(scenario==='root')e.root=1;
     if(scenario==='subtle')p.subtle=1;
     if(scenario==='path')p.evPath=1;
     if(scenario==='burrow')p.burrow={ready:true};
     if(scenario==='slow'){e.surfSlow=1;e.airDaze=1}
     if(scenario==='exhausted'){p.fv=0;p.actions=0}
     const before=structuredClone(state);
     const skills=availableSkills(p);
     entries.push([cls,talents,scenario,skills,
      [...new Set(['hit','move',...skillPool(p),...skills])].map(k=>[k,...[1,2,3].map(n=>abilityRange(p,k,n))]),
      pendingReserved(p),reachable(p,2),reachable(e,enemyMove(e)),enemyRange(e),enemyMove(e),
      chooseEnemyTarget(e,[p,q])?.id,chooseEnemyTarget(e,[q,p])?.id,
      before,structuredClone(state)]);
    }
   }
  }
  const hash=crypto.createHash('sha256').update(JSON.stringify(entries)).digest('hex');
  assert.deepEqual({entries:entries.length,randomCalls:rolls.length,hash},{
   entries:63,randomCalls:0,hash:'f53748ecc7e3954f4044ca6f8cd312091e65b3a2d25237e3cccb39afca83788a'
  });
  console.log('Fase 7.2: 63 escenarios de consultas de combate idénticos a 7.1 OK');
 }finally{Math.random=original}
};
