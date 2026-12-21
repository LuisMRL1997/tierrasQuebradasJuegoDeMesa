module.exports = function equivalenciaPersistencia35() {
 const assert = require('node:assert/strict');
 const crypto = require('node:crypto');
 const originalRandom = Math.random;
 const originalGet=localStorage.getItem, originalSet=localStorage.setItem;
 const rolls=[], snapshots=[];
 let seed=1935, stored=null;
 const clone=value=>JSON.parse(JSON.stringify(value));
 const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
 Math.random=()=>{
  seed=seed*16807%2147483647;
  const value=seed/2147483647;
  rolls.push(value);
  return value;
 };
 localStorage.getItem=key=>key===KEY?stored:null;
 localStorage.setItem=(key,value)=>{if(key===KEY)stored=value};
 const starter={
  aruspice:['heal','wildAruspice'],
  conjurador:['summon','fire'],
  evocador:['evshield','evEcho'],
  arcanista:['acDis','acDeep'],
  barbaro:['charge','baIra'],
  encantador:['pulse','enRapid'],
  mistico:['link','echoBond']
 };
 function fresh(cls,i){
  const [skill,talent]=starter[cls];
  const p={name:'Heroe '+i,cls,attrs:[5,0,0,0,0,0,0,0,0,0],
   level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',
   learned:{[skill]:1},talents:[talent]};
  if(!initialTalent(p))p.talents=[talentOptions(p).find(k=>initialTalent({...p,talents:[k]}))];
  if(!validLearned(p)||!hasLearned(p))p.learned={[skillPool(p).find(k=>!isUlt(k)&&validLearned({...p,learned:{[k]:1}})&&hasLearned({...p,learned:{[k]:1}}))]:1};
  if(!canWeapon(p,p.weapon))p.weapon=WEAP.findIndex((_,k)=>canWeapon(p,k));
  return p;
 }
 function capture(fn){
  try{return {value:fn()}}catch(error){return {error:error.name}}
 }
 function remember(label,operation,input,previous){
  const before=rolls.length;
  const oldAura=auraLoading;
  const result=capture(operation);
  assert.equal(state,previous,'conserva referencia de campaña activa');
  assert.equal(auraLoading,oldAura,'restaura contexto de atributos');
  snapshots.push({label,rolls:rolls.length-before,result:clone(result),
   input:clone(input),active:clone(previous)});
  return result;
 }
 const variants={
  actual(){},
  inventory(x){delete x.personalInventory;x.items={bread:3,potion:2};
   x.conjured={conjwater:[2,3]};
   for(const p of x.party){delete p.inventory;delete p.conjured;}},
  progression(x){for(const k of ['progressionVersion','relicInventory','books','traits','traitChoices',
   'traitChoicesGranted','resolvedEncounters','rewardedEncounters','nextRelicId','encounterId','nextEncounterId'])delete x[k];
   for(const p of x.party){p.gear.relics=[];delete p.tp;delete p.bookAttrs;}},
  stats(x){delete x.stats58;delete x.balance;delete x.scale55;delete x.balance093;
   for(const p of x.party){p.attrs.pop();p.saves=0;}},
  physical(x){delete x.physicalVersion59;
   Object.assign(x.party[0],{baThrows:1,baMelee:2,talTurn:{powerReady:true}});},
  timeline(x){if(x.phase==='battle'){delete x.timeline51;for(const e of x.enemies)delete e.agility;}},
  repertoire(x){for(const e of x.enemies){delete e.ai62;delete e.rad61;}},
  classLegacy(x){
   delete x.evocation0106;delete x.arcane0109;delete x.fireStandard0103;
   delete x.normality010;
   for(const p of x.party){
    if(p.cls==='aruspice')p.talents=['wild'];
    if(p.cls==='evocador')p.learned={viridian:1};
    if(p.cls==='arcanista')p.learned={laser:1};
    if(p.cls==='conjurador'){p.learned={immolate:2};p.talents=['fire'];}
    if(p.cls==='mistico')p.learned={echo:1};
   }
  },
  oldDefaults(x){
   for(const k of ['equip090','strength092','balance094','airZones','geysers','headSerial','distSerial','wildSpiderSerial'])delete x[k];
   for(const p of x.party){delete p.ammoBags;delete p.rejuv;delete p.renew;delete p.armorDur;}
  },
  invalidVersion(x){x.version=99;},
  invalidAttrs(x){x.party[0].attrs[0]=-1;},
  invalidId(x){x.party[0].id='p9';},
  invalidRelic(x){x.party[0].gear.relics=['not-a-relic'];},
  invalidTalent(x){x.party[0].talents.push('not-a-talent');},
  invalidBook(x){x.books.strength=-1;},
  invalidPhase(x){x.phase='desconocida';},
  invalidStage(x){x.stage=MAPS.length;}
 };
 try{
  render=()=>{};
  const classes=Object.keys(C);
  for(const size of [1,2,4])for(let offset=0;offset<classes.length;offset++){
   state=null;stored=null;
   draft=Array.from({length:size},(_,i)=>fresh(classes[(offset+i)%classes.length],i));
   start();
   assert(state,'no inicia '+JSON.stringify(draft));
   assert(validImport(clone(state)),'campamento invalido '+classes[offset]);
   const camp=clone(state);
   newEncounter();
   assert(validImport(clone(state)),'batalla invalida '+classes[offset]);
   const battle=clone(state);
   for(const [phase,base] of [['camp',camp],['battle',battle]]) {
    for(const [name,mutate] of Object.entries(variants)){
     state=clone(base);
     const previous=state;
     const candidate=clone(base);
     mutate(candidate);
     const validation=remember([size,offset,phase,name,'validar'],
      ()=>validImport(candidate),candidate,previous);
     if(name==='actual')assert.equal(validation.value,true);
     if(name.startsWith('invalid'))assert.equal(validation.value,false,name);
     if(name.startsWith('invalid'))continue;
     // Una carga heredada puede ser admitida por load aunque no supere validImport.
     const loadedInput=clone(base);
     mutate(loadedInput);
     const loaded=remember([size,offset,phase,name,'migrar'],
      ()=>initState(loadedInput),loadedInput,previous);
     assert(loaded.value,'carga '+name);
     if(loaded.value){
      const again=clone(loaded.value);
      assert(remember([size,offset,phase,name,'recargar'],()=>initState(again),again,previous).value,'recarga '+name);
     }
    }
    state=clone(base);
    assert(save(),'guardado local simulado');
    const written=JSON.parse(stored);
    assert(remember([size,offset,phase,'guardar-cargar'],()=>load(),written,state).value,'carga desde almacenamiento');
   }
  }
  state=null;
  for(const candidate of [null,{},[],{party:[]},{party:[null]},{party:[{}]}]){
   remember(['entrada-incompleta'],()=>validImport(candidate),candidate,null);
  }
  for(const raw of [null,'{invalido','null','{}']){
   stored=raw;
   remember(['storage-invalido',raw],()=>load(),raw,null);
  }
  const result={snapshots:snapshots.length,randomCalls:rolls.length,
   randomHash:hash(rolls),stateHash:hash(snapshots)};
  assert.deepEqual(result,{
   snapshots:1522,
   randomCalls:692,
   randomHash:'af158aa6077e07714a623a22548c29580f83f092f03a31c43ad6c23fbb3557b0',
   stateHash:'8bcaabe7c52739f1d3d5c7f5b828b058c6ac7c93e89cc7e089e9fdc5994c90a8'
  });
  console.log('EQUIVALENCIA35',JSON.stringify(result));
  console.log('Fase 3.5: persistencia, 1522 estados y 692 tiradas identicas a 3.4 OK');
 }finally{
  Math.random=originalRandom;
  localStorage.getItem=originalGet;
  localStorage.setItem=originalSet;
 }
};
