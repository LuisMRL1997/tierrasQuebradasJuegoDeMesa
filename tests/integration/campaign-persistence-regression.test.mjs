import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createCombatSession} from '../helpers/combat-session.mjs';
import {C, WEAP, WREQ, WEAPON_ATTRS, OFFHAND, ARM, WEAPON_FAMILY, SPELL_ADJUSTMENT_093,
  LEGACY_WEAPON_REQUIREMENTS_55, LEGACY_ARMOR_REQUIREMENTS_55, LEGACY_OFFHAND_REQUIREMENTS_55,
  ARMOR_BUCKETS_55, ITEMS, THROW_ITEMS, THROW_SKILLS, AMMO_BAGS, MAPS} from '../../js/data/catalogs.mjs';
import {historicArmor, historicFamilies, historicRequirements, historicWeapons} from '../helpers/historic-catalogs.mjs';
import {COSTS_55} from '../../js/data/equipment-progression.mjs';
import {LEGACY_SAVE_KEY as KEY} from '../../js/systems/save-session.mjs';


test("compatibilidadEquipamiento23", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {


   const rand=Math.random;Math.random=()=>0.5;
   try{
    session.draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
    session.start();session.newEncounter();
    const save=JSON.parse(JSON.stringify(session.state));
    delete save.scale55;delete save.equip090;
    const p=save.party[0];
    p.attrs=[50,0,0,0,0,0,0,0,0,0];
    p.weapon=13;p.gear.armor=12;p.offhand='shield2';p.armorDur=3;p.armor=ARM[12].armor;
    assert.ok(session.validImport(JSON.parse(JSON.stringify(save))),'una partida antigua con equipo avanzado debe seguir siendo importable');
    const loaded=session.initState(save);
    assert.equal(loaded.scale55,true);
    assert.deepEqual(loaded.party[0].legacy55,{weapon:13,armor:12,offhand:'shield2'});
    assert.equal(loaded.party[0].weapon,13);assert.equal(loaded.party[0].gear.armor,12);assert.equal(loaded.party[0].offhand,'shield2');
    assert.equal(session.pieceCost55(loaded.party[0],'weapon',13),2);
    assert.equal(session.pieceCost55(loaded.party[0],'armor',12),2);
    assert.equal(session.pieceCost55(loaded.party[0],'offhand','shield2'),3);
    assert.equal(loaded.party[0].armorDur,3,'la armadura deteriorada debe conservar su durabilidad al cargar');
    assert.ok(session.getStats(loaded.party[0]).armor>=ARM[12].armor);
    assert.ok(session.validImport(JSON.parse(JSON.stringify(loaded))),'la partida migrada debe seguir siendo importable');
    const roundTrip=session.initState(JSON.parse(JSON.stringify(loaded)));
    assert.deepEqual(roundTrip.party[0].legacy55,loaded.party[0].legacy55);
    assert.equal(roundTrip.party[0].weapon,13);assert.equal(roundTrip.party[0].gear.armor,12);assert.equal(roundTrip.party[0].offhand,'shield2');
    assert.equal(roundTrip.party[0].armorDur,3);
   }finally{Math.random=rand;}
   const catalogSnapshot={
    WEAP:historicWeapons,WREQ:historicRequirements,WEAPON_ATTRS,OFFHAND,ARM:historicArmor,WEAPON_FAMILY:historicFamilies,SPELL_ADJUSTMENT_093,COSTS_55,
    LEGACY_WEAPON_REQUIREMENTS_55,LEGACY_ARMOR_REQUIREMENTS_55,LEGACY_OFFHAND_REQUIREMENTS_55,
    ARMOR_BUCKETS_55:[...ARMOR_BUCKETS_55],ITEMS,THROW_ITEMS,THROW_SKILLS,AMMO_BAGS
   };
   const catalogHash=createHash('sha256').update(JSON.stringify(catalogSnapshot,(key,value)=>value===undefined?{$undefined:true}:value)).digest('hex');
   assert.equal(catalogHash,'a069973dc8d84215a4b12a3235ffea70ff1767ed58cda31d22841690be6b2737',
    'importar, iniciar partidas, combatir y cargar guardados no debe duplicar ni mutar los catálogos de equipo');
   console.log('Regresiones 2.3: costes históricos, guardados antiguos y armadura deteriorada OK');
 } finally { Math.random = previousRandom; }
});

test("migracionFisica", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {

   Math.random=()=>0.5;
   session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
   session.start();session.state.party[0].attrs[1]=12;session.newEncounter();
   const copy=x=>JSON.parse(JSON.stringify(x));
   let old=copy(session.state);delete old.physicalVersion59;
   const p=old.party[0];Object.assign(p,{baThrows:1,baMelee:2,baThrow:true,talTurn:{powerReady:true}});
   session.state=null;assert(session.validImport(old));const game=session.initState(old);assert.equal(game.party[0].physical59,5);
   assert(session.validImport(game));assert.equal(session.initState(copy(game)).party[0].physical59,5);
   const g=copy(game);delete g.physicalVersion59;
   Object.assign(g.party[0],{cls:'encantador',talents:['enDrones'],learned:{pulse:1},drive46:4,bots32:1});
   const enc=session.initState(g).party[0];assert.deepEqual([enc.physical59,enc.drive46],[2,1]);
   console.log('Migración sin duplicar la reserva OK')
 } finally { Math.random = previousRandom; }
});

test("guardarRadiancia", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
  Math.random=()=>.5;
   session.draft=[{name:'Lucas',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
   session.start();session.newEncounter();const e=session.state.enemies[0];Object.assign(e,session.profile50('auxiliar','aruspice'),{master57:true,level:13,fv:8,maxFV:8});delete e.rad61;session.enemyRepertoires.learnRadiance(e);
   assert.ok(session.cast61(e,'herbal',e));assert.ok(session.roster50().includes('Herbal'));session.order51();
   const x=JSON.parse(JSON.stringify(session.state));assert.ok(session.validImport(x));assert.deepEqual(session.initState(x).enemies[0].rad61,e.rad61);
   delete x.enemies[0].rad61;assert.ok(session.initState(x).enemies[0].rad61);
   console.log('Herbal, ficha y migración de teurgos OK')
 } finally { Math.random = previousRandom; }
});

test("equivalenciaPersistencia35", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {

   const originalRandom = Math.random;
   const originalGet=session.localStorage.getItem, originalSet=session.localStorage.setItem;
   const rolls=[], snapshots=[];
   let seed=1935, stored=null;
   const clone=value=>JSON.parse(JSON.stringify(value));
   const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
   Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
   };
   session.localStorage.getItem=key=>key===KEY?stored:null;
   session.localStorage.setItem=(key,value)=>{if(key===KEY)stored=value};
   const starter={
    aruspice:['heal','wildAruspice'],
    conjurador:['summon','fire'],
    evocador:['evshield','evRepair'],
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
    if(!session.initialTalent(p))p.talents=[session.talentOptions(p).find(k=>session.initialTalent({...p,talents:[k]}))];
    if(!session.validLearned(p)||!session.hasLearned(p))p.learned={[session.skillPool(p).find(k=>!session.isUlt(k)&&session.validLearned({...p,learned:{[k]:1}})&&session.hasLearned({...p,learned:{[k]:1}}))]:1};
    if(!session.canWeapon(p,p.weapon))p.weapon=WEAP.findIndex((_,k)=>session.canWeapon(p,k));
    return p;
   }
   function capture(fn){
    try{return {value:fn()}}catch(error){return {error:error.name}}
   }
   function remember(label,operation,input,previous){
    const before=rolls.length;
    const oldAura=session.auraLoading;
    const result=capture(operation);
    assert.equal(session.state,previous,'conserva referencia de campaña activa');
    assert.equal(session.auraLoading,oldAura,'restaura contexto de atributos');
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
    session.render=()=>{};
    const classes=Object.keys(C);
    for(const size of [1,2,4])for(let offset=0;offset<classes.length;offset++){
     session.state=null;stored=null;
     session.draft=Array.from({length:size},(_,i)=>fresh(classes[(offset+i)%classes.length],i));
     session.start();
     assert(session.state,'no inicia '+JSON.stringify(session.draft));
     assert(session.validImport(clone(session.state)),'campamento invalido '+classes[offset]);
     const camp=clone(session.state);
     session.newEncounter();
     assert(session.validImport(clone(session.state)),'batalla invalida '+classes[offset]);
     const battle=clone(session.state);
     for(const [phase,base] of [['camp',camp],['battle',battle]]) {
      for(const [name,mutate] of Object.entries(variants)){
       session.state=clone(base);
       const previous=session.state;
       const candidate=clone(base);
       mutate(candidate);
       const validation=remember([size,offset,phase,name,'validar'],
        ()=>session.validImport(candidate),candidate,previous);
       if(name==='actual')assert.equal(validation.value,true);
       if(name.startsWith('invalid'))assert.equal(validation.value,false,name);
       if(name.startsWith('invalid'))continue;
       // Una carga heredada puede ser admitida por load aunque no supere validImport.
       const loadedInput=clone(base);
       mutate(loadedInput);
       const loaded=remember([size,offset,phase,name,'migrar'],
        ()=>session.initState(loadedInput),loadedInput,previous);
       assert(loaded.value,'carga '+name);
       if(loaded.value){
        const again=clone(loaded.value);
        assert(remember([size,offset,phase,name,'recargar'],()=>session.initState(again),again,previous).value,'recarga '+name);
       }
      }
      session.state=clone(base);
      assert(session.save(),'guardado local simulado');
      const written=JSON.parse(stored);
      assert(remember([size,offset,phase,'guardar-cargar'],()=>session.load(),written,session.state).value,'carga desde almacenamiento');
     }
    }
    session.state=null;
    for(const candidate of [null,{},[],{party:[]},{party:[null]},{party:[{}]}]){
     remember(['entrada-incompleta'],()=>session.validImport(candidate),candidate,null);
    }
    for(const raw of [null,'{invalido','null','{}']){
     stored=raw;
     remember(['storage-invalido',raw],()=>session.load(),raw,null);
    }
    const result={snapshots:snapshots.length,randomCalls:rolls.length,
     randomHash:hash(rolls),stateHash:hash(snapshots)};
    assert.deepEqual(result,{
     snapshots:1522,
     randomCalls:697,
     randomHash:'bdbc3772d66bd2d3fcd68bf14eae472b70cbda31ef3718cb534991513b5ec336',
     stateHash:'e89ff9ab0e8da074f5b35b4f0e8a118d9d84a23cdbb767684ec4f76fb1455470'
    });
    assert.equal(hash(snapshots.filter(s=>!s.active?.party?.some(p=>p.cls==='evocador')&&!s.input?.party?.some(p=>p?.cls==='evocador'))),'689fdc2178f3664d1bddf4a5e45f51ba7d65a661a47a1c704c85f570c9c238ee');
    console.log('EQUIVALENCIA35',JSON.stringify(result));
    console.log('Fase 3.5: persistencia, 1522 estados, 1018 sin Éter y 697 tiradas con el nuevo balance OK');
   }finally{
    Math.random=originalRandom;
    session.localStorage.getItem=originalGet;
    session.localStorage.setItem=originalSet;
   }
 } finally { Math.random = previousRandom; }
});
