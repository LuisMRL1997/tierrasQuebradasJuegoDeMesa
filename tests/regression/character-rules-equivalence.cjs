module.exports=function characterRulesEquivalence(){
 const assert=require('node:assert/strict'),crypto=require('node:crypto');
 const entries=[],rolls=[];
 const original=Math.random;
 Math.random=()=>{rolls.push(0.5);return 0.5};
 try{
  for(const cls of Object.keys(C))for(const level of [1,5,10]){
   const choices=cls==='conjurador'?[[],['fire'],['water','earth'],['fire','air','water','tempestSpec']]:[[]];
   for(const talents of choices){
    const p={id:'p0',name:'Ada',cls,level,attrs:[6,5,5,5,5,5,5,5,5,5],weapon:defaultWeapon({cls}),
     gear:{armor:1,relics:[]},offhand:'none',talents:[...talents],learned:{},hp:20,fv:12,actions:3,saves:0,
     armor:0,armorDur:0,used:{},talTurn:{},pain:{},x:1,y:1};
    state={party:[p],enemies:[],fam:[],walls:[],phase:'camp',traits:[],stock:{armor:[0,1]}};
    const keys=skillPool(p);
    for(const k of keys)if(S[k])p.learned[k]=Math.min(3,maxSkill26(k));
    entries.push([cls,level,talents,keys,hasLearned(p),wisdomUsed(p),wisdomFree(p),validSpecs(p),
     keys.filter(k=>S[k]).map(k=>[k,rank(p,k),skillCost(p,k),canRank(p,k),rankedFVCost(p,k)]),
     talentOptions(p).map(k=>[k,canTalent(p,k)]),initialTalent(p)]);
    const trimmed=structuredClone(p);
    trimWisdom(trimmed);
    entries.push(['trim',trimmed.learned,wisdomFree(trimmed)]);
    const equipment=WEAP.map((w,i)=>[i,weaponClassOK(p,i),canWeapon(p,i),pieceCost55(p,'weapon',i)]);
    entries.push(['equipment',equipment,ARM.map((a,i)=>[i,canArmor(p,i),gearLegal(p,'armor',i,false)]),
     Object.keys(OFFHAND).map(k=>[k,canOffhand(p,k),pieceCost55(p,'offhand',k)])]);
    const q={...p,weapon:WEAP.length+1,offhand:'unknown',gear:{armor:ARM.length+1}};
    normalizeEquipment(q);
    entries.push(['normalize',q.weapon,q.offhand,q.gear,strengthUsed(q),strengthFree(q),weaponPower(q)]);
    const legacy={...p,legacy55:{weapon:p.weapon,armor:1,offhand:'none'}};
    entries.push(['legacy',pieceCost55(legacy,'weapon',p.weapon),pieceCost55(legacy,'armor',1),
     pieceCost55(legacy,'offhand','none'),strengthUsed(legacy)]);
   }
  }
  const hash=crypto.createHash('sha256').update(JSON.stringify(entries)).digest('hex');
  assert.deepEqual({entries:entries.length,randomCalls:rolls.length,hash},{
   entries:150,randomCalls:0,hash:'a637e12e5d5d313f4e027a7536a935dab8674d2146c41609b5597e36b6c6e65e'
  });
  console.log('Fase 7.1: 150 casos de aprendizaje, talentos y equipo idénticos a 6.8 OK');
 }finally{Math.random=original}
};
