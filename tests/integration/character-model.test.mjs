import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {historicArmor, historicWeapons} from '../helpers/historic-catalogs.mjs';
import {characterModel} from '../helpers/character-model.mjs';
import {WEAPON_FAMILY} from '../../js/data/weapons.mjs';
import {baseStats} from '../../js/systems/player-stats.mjs';

test('fórmulas base sin equipos ni efectos',()=>{
  const values=Object.freeze([6,5,4,10,5,6,12,10,9,10]);
  const options={level:5,cls:'evocador',weapon:3,agile:true,masteryHP:0,
   rush:1,reflex:true,extraCrit:2,slots:3};
  const base=baseStats(values,options);
  assert.deepEqual(base,{
   hp:27,dmg:8,fv:10,hpRegen:1,durBonus:2,general:4,single:5,area:3,penetration:2,
   regen:2,actions:3,move:3,saves:2,critEvery:6,crit:13,reduction:0,relicSlots:3,armor:0
  });
  const echo=baseStats(values,{...options,cls:'mistico',agile:false});
  assert.equal(echo.dmg,11);
  assert.equal(echo.reduction,1);
  assert.equal(echo.actions,2);
  assert.equal(echo.move,3);
});

test('requisitos de rango, especialización y Tempestad',()=>{
 const c=characterModel();
 const {canTalent,validSpecs,needsTempest,talentOptions}=c;
 const p={id:'p0',cls:'conjurador',level:3,talents:[],learned:{},tp:1};
 assert.equal(canTalent(p,'fire'),true);
 p.talents=['fire'];
 assert.equal(canTalent(p,'water'),false,'a second specialization is unavailable before level 4');
 p.level=4;
 assert.equal(canTalent(p,'water'),true);
 p.talents=['fire','water'];
 assert.equal(canTalent(p,'air'),false,'a third specialization is unavailable before level 7');
 p.level=7;
 assert.equal(canTalent(p,'air'),true);
 p.talents.push('air');
 p.level=10;
 assert.equal(validSpecs(p),true);
 assert.equal(needsTempest(p),true);
 assert.deepEqual(talentOptions(p),['tempestSpec']);
 assert.equal(canTalent(p,'tempestSpec'),true);
 p.talents.push('tempestSpec');
 p.level=9;
 assert.equal(validSpecs(p),false);

 const barbarian={id:'p1',cls:'barbaro',level:20,talents:[],learned:{},tp:1};
 assert.equal(canTalent(barbarian,'baScavenge4'),false,'Rebuscar IV requires Rebuscar III');
 barbarian.talents=['baScavenge3'];
 assert.equal(canTalent(barbarian,'baScavenge4'),true);
 const engineer={id:'p2',cls:'encantador',level:20,talents:[],learned:{},tp:1};
 assert.equal(canTalent(engineer,'enFeedback'),false,'Retroalimentación requires Disparo rápido');
 engineer.talents=['enRapid'];
 assert.equal(canTalent(engineer,'enFeedback'),true);
 console.log('Talentos: requisitos de rango, niveles de especialización y Tempestad OK');
});

test('opciones y talentos disponibles de las siete clases en ocho niveles',()=>{
 const c=characterModel();
 const {talentOptions,canTalent}=c;
 const levels=[1,4,5,7,10,13,16,20];
 const expected={
  aruspice:[67,35],conjurador:[[163,84],[164,85],[164,85],[165,85],[179,93],[179,93],[179,93],[179,93]],
  evocador:[65,33],arcanista:[60,34],barbaro:[80,36],encantador:[76,33],mistico:[60,28]
 };
 for(const [cls,baseline] of Object.entries(expected))for(let i=0;i<levels.length;i++){
  const level=levels[i];
  const talents=cls==='conjurador'
   ?['fire','water','air','earth','wild','normality','distortion',...(level>=10?['tempestSpec']:[])]
   :[];
  const player={id:'p0',cls,level,talents,learned:{}};
  const options=talentOptions(player);
  const learnable=options.filter(key=>canTalent(player,key));
  const [optionCount,learnableCount]=Array.isArray(baseline[0])?baseline[i]:baseline;
  assert.equal(options.length,optionCount,`${cls} options at level ${level}`);
  assert.equal(learnable.length,learnableCount,`${cls} learnable talents at level ${level}`);
 }
 console.log('Talentos: opciones y disponibilidad por clase y nivel OK');
});

test('567 fichas, atributos y daños: balance de atributos de las siete clases',()=>{
 const c=characterModel();
 const {C,ATTR,partyAuraKeys,effectiveAttr,getStats,strengthTotal,wisdom,armContribution,skill58,auraContext,ecoRestore}=c;
 const hash=createHash('sha256'), otherClasses=createHash('sha256');
 let count=0;
 const talents={
  aruspice:['devotion2','deer','wildAruspice2'],conjurador:['earth','earthSkin2','cjAdapt'],
  barbaro:['baPower2','baReflex'],evocador:['evLead2','evStrike3'],
  arcanista:['acLuck','acSky2'],encantador:['enGenius2','enOver','enRes','enPerfect2'],
  mistico:['ecoAdapt','ecoKnow','ecoSpeed2','ecoVar','ecoLegacy','ecoSym2']
 };
 function hero(cls,id,level){
  return {id,cls,name:cls,level,attrs:ATTR.map((_,i)=>(i*7+level)%17),weapon:0,
   gear:{armor:1,relics:[]},hp:8,fv:5,x:1,y:1,learned:{},talents:[],offhand:'none'};
 }
 function record(p){
  const attributes=ATTR.map((_,i)=>effectiveAttr(p,i));
  const stats=getStats(p);
  assert(Object.values(stats).every(Number.isFinite),p.cls);
  const row=JSON.stringify([p.cls,p.level,attributes,stats,strengthTotal(p),wisdom(p),
   armContribution(p,true),armContribution(p,false,true),skill58(p,'shout'),skill58(p,'hit')])+'\n';
  hash.update(row);
  if(!['aruspice','conjurador','evocador'].includes(p.cls))otherClasses.update(row);
  count++;
 }
 for(const cls of Object.keys(C))for(const level of [1,3,5,7,10,13,20,32]){
  for(const weapon of [0,3])for(const mode of ['draft','camp','battle','spent','loading']){
   const p=hero(cls,'p0',level),a=hero('barbaro','p1',9),m=hero('mistico','p2',7);
   p.weapon=weapon;
   a.talents=[partyAuraKeys[0],partyAuraKeys[1],partyAuraKeys[4]+'2'];
   a.auraSpent=mode==='spent';
   m.talents=['echoBond','echoBond2','ecoSym2'];
   m.copyAlly=p.id;m.x=2;
   c.state={phase:mode==='camp'?'camp':'battle',party:[p,a,m],fam:[],enemies:[],stage:2,round:1,
    traits:['constitution','dynamism','dynamism','illumination'],relicInventory:[]};
   if(mode==='draft'){
    c.draft=[p,a];delete p.id;delete a.id;c.state=null;record(p);continue;
   }
   p.talents=talents[cls].slice();
   p.bookAttrs=ATTR.map((_,i)=>i%3);
   p.gear.armor=level%5;
   p.gear.relics=weapon?['colossusGauntlet','ancientBlood']:['lens','ward'];
   p.hp=level%2?1:30;
   if(cls==='mistico'){
    p.copyAlly=a.id;p.ecoSeen=['x','y'];p.copyEnemy={armor:2,agility:3,luck:5};
   }
   if(cls==='aruspice')p[['wolf','bear','tiger'][level%3]]=true;
   if(mode!=='camp'){
    Object.assign(p,{distortionMarks:level%6,acFadeLoads:level%4,acHasteMove:1,
     earthDazedActive:2,earthGuard:1,armorBroken:true,bone31:1,baOrch:2,
     suit37:level%2===1,master37:2,forge45:3,weapon32:{k:'enChannel',n:2},
     armor32:{k:'enAdapt',n:3,master47:2,owner:p.id}});
   }
   if(mode==='loading'){
    const saved=c.state;
    // La carga puede tener una campaña distinta de la activa.
    c.state={...saved,phase:'camp'};
    auraContext(saved,()=>record(p));c.state=saved;
   }else record(p);
  }
 }
 for(const cls of Object.keys(C)){
  const p=hero('mistico','p0',12),q=hero(cls,'p1',7);
  p.talents=talents.mistico.slice();p.copyAlly=q.id;
  c.state={phase:'battle',party:[p,q],fam:[],enemies:[],stage:1};
  c.ecoCtx={p,old:{cls:p.cls,talents:p.talents,learned:p.learned}};
  p.cls=cls;p.talents=talents[cls].slice();
  try{record(p)}finally{ecoRestore()}
 }
 assert.equal(count,567);
 // Regresión del nuevo balance, incluido el subconjunto de cuatro clases.
 assert.equal(otherClasses.digest('hex'),'ea0e30985b858d78599b46538820546eca14e29e0b6510cc67790572ebb6aa6f');
 assert.equal(hash.digest('hex'),'6837b3d7b14aea7ad3ddc80b183f7d234123d5428d05f94c45f2e49315701675');
 console.log('567 fichas: nuevo balance de atributos y daños de siete clases OK');
});

test('150 casos de repertorio, talentos y equipo conservan sus reglas de 6.8',()=>{
 const c=characterModel();
 const WEAP=historicWeapons,ARM=historicArmor;
 const {C,S,OFFHAND,defaultWeapon,skillPool,maxSkill26,hasLearned,wisdomUsed,wisdomFree,validSpecs,rank,skillCost,canRank,rankedFVCost,talentOptions,canTalent,initialTalent,trimWisdom,weaponClassOK,canWeapon,pieceCost55,canArmor,gearLegal,canOffhand,normalizeEquipment,strengthUsed,strengthFree,weaponPower}=c;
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
    c.state={party:[p],enemies:[],fam:[],walls:[],phase:'camp',traits:[],stock:{armor:[0,1]}};
    const keys=skillPool(p).filter(k=>!k.startsWith('rad'));
    for(const k of keys)if(S[k])p.learned[k]=Math.min(3,maxSkill26(k));
    entries.push([cls,level,talents,keys,hasLearned(p),wisdomUsed(p),wisdomFree(p),validSpecs(p),
     keys.filter(k=>S[k]).map(k=>[k,rank(p,k),skillCost(p,k),canRank(p,k),rankedFVCost(p,k)]),
     talentOptions(p).filter(k=>!['deer2','radFlourish','radFuneral','radLastWill','radLastWill2','radLastWill3'].includes(k)).map(k=>[k,canTalent(p,k)]),initialTalent(p)]);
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
  // Referencia actualizada con Ataduras; excluye los otros rediseños y la familia Pistola.
  // Solo cambian las opciones de Martirio y Entereza; la referencia anterior se conserva sin ellas.
  const newTalents=new Set(['radMartyr','radMartyr2','radFortitude','radFortitude2','radFortitude3','radFortitude4','radFortitude5']);
  const historic=entries.map(e=>e[0]==='aruspice'?e.map((v,i)=>i===9?v.filter(([k])=>!newTalents.has(k)):v):e);
  assert.equal(createHash('sha256').update(JSON.stringify(historic)).digest('hex'),'e1612122e90fc906170304a4b75790ce1693fea66f4b38ac45cad74a638521ef');
  const unchanged=historic.filter((_,i)=>!['arcanista','barbaro','conjurador'].includes(entries[Math.floor(i/5)*5][0]))
   .map(e=>e[0]==='equipment'?[e[0],e[1].filter(w=>WEAPON_FAMILY[w[0]]!==3),...e.slice(2)]:e);
  assert.equal(createHash('sha256').update(JSON.stringify(unchanged)).digest('hex'),'96df29ca34ab07e2c36d6f74921f511725ed08304ca13940df515fedad67300f');
  const hash=createHash('sha256').update(JSON.stringify(entries)).digest('hex');
  assert.deepEqual({entries:entries.length,randomCalls:rolls.length,hash},{
   entries:150,randomCalls:0,hash:'bec96805c076e295d6d5ab99db36d5e2a19a0693df34c1f6fbc6a326f8f2f54d'
  });
  console.log('Fase 7.1: 150 casos de aprendizaje, talentos y equipo: referencia actualizada de aprendizaje OK');
 }finally{Math.random=original}
});

test('Instinto salvaje y especialización Salvaje no se confunden',()=>{
 const {talentOptions,talRank,talentUI}=characterModel();
 const aruspice={id:'p0',cls:'aruspice',level:20,talents:[],learned:{}};
 const conjurador={id:'p1',cls:'conjurador',level:20,talents:[],learned:{}};
 assert(talentOptions(aruspice).includes('wildAruspice'));
 assert(!talentOptions(aruspice).includes('wild'));
 assert(talentOptions(conjurador).includes('wild'));
 assert.equal(talRank({...aruspice,talents:['wildAruspice']},'wildAruspice'),1);
 assert.equal(talRank({...aruspice,talents:['wildAruspice2']},'wildAruspice'),2);
 assert.equal(talRank({...aruspice,talents:['wild']},'wildAruspice'),0);
 assert.equal(talRank({...aruspice,talents:['wildAruspice']},'wild'),0);
 assert(talentUI(aruspice,0,false).includes('Instinto salvaje I'));
 assert(!talentUI(aruspice,0,false).includes('Especialización en Salvaje'));
 assert(talentUI(conjurador,1,false).includes('Especialización en Salvaje'));
});
