import test from 'node:test';
import {createRequire} from 'node:module';
import {createCombatSession} from '../helpers/combat-session.mjs';

const require = createRequire(import.meta.url);

test("action-pipeline-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const original=Math.random, rolls=[], trace=[], saves=[];
 let seed=1967;
 Math.random=()=>{
  seed=seed*16807%2147483647;
  const value=seed/2147483647;
  rolls.push(value);
  return value;
 };
 session.render=()=>{};
 session.save=()=>{saves.push(structuredClone(session.state));return true};
 function fixture(cls,learned,talents){
  const p={id:'p0',name:'Ada',cls,attrs:[5,5,5,5,5,5,5,5,5,5],level:10,
   hp:20,fv:12,actions:8,attacks:0,weapon:0,armor:0,armorDur:0,
   gear:{armor:1,relics:[]},offhand:'none',talents,learned,
   inventory:{stone:2,knife:2,gel:2},conjured:{conjknives:[3]},used:{},talTurn:{},pain:{},
   saves:0,x:1,y:1,relicBattle:{},relicTurn:{}};
  const enemy={id:'e0',name:'Objetivo',hp:100,max:100,range:1,x:2,y:1,armor:0};
  const other={id:'e1',name:'Segundo',hp:100,max:100,range:1,x:4,y:3,armor:0};
  session.state={party:[p],order:['p0'],active:0,phase:'battle',practice:true,enemies:[enemy,other],
   fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory:[],
   progressionVersion:1,traits:[],items:{gel:2}};
  return {p,enemy,other};
 }
 function step(p,key,x,y,execute=false){
  session.selected=key;
  const available=session.canUseSkill(p,key), definition=session.skillDef(p,key);
  const target=session.valid(p,key,x,y);
  trace.push(['before',key,available,definition,target,structuredClone(session.state)]);
  if(execute){
   assert.ok(target,'Debe ser válido: '+key);
   session.act(x,y);
   trace.push(['after',key,session.selected,structuredClone(session.state)]);
  }
 }
 try{
  {
   const {p,enemy}=fixture('barbaro',{charge:1,baShock:1,prepare:1,shout:1},['baIra']);
   step(p,'hit',8,8);
   step(p,'hit',enemy.x,enemy.y,true);
   step(p,'throwKnife',enemy.x,enemy.y,true);
   step(p,'throwConj',enemy.x,enemy.y,true);
   step(p,'throwStone',enemy.x,enemy.y);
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
   entries:30,randomCalls:2,
   stateHash:'84b86ed9a6e7f5c707a998c143a7ae719bdd13c16ce30d137760902827337ee6',
   randomHash:'bb843bbdd7070580483e4a1807bd229c404e1aaa819bd368d1db44dc5f34010b',
   saveHash:'e4b6650c56023bc4b2ca64be0e279f3c93630c1d49c966dafe5f02625006be5f'
  });
  console.log('Fase 6.7: 31 entradas, 2 tiradas y guardados de acciones con nuevas afinidades OK');
 }finally{Math.random=original}
 } finally { Math.random = previousRandom; }
});

test("combat-context-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const shape=Object.keys(session.combatClassContext).sort().map(key=>{
  const descriptor=Object.getOwnPropertyDescriptor(session.combatClassContext,key);
  return [key,typeof session.combatClassContext[key],!!descriptor.get,!!descriptor.set,descriptor.configurable,descriptor.enumerable];
 });
 const additions=new Set(['FROST_SKILLS','ELECTRIC_SKILLS','FROST_AMMO','FROST_AMMO_SKILLS',
  'frostAmmoCount','frostAmmoOptions','frostSelected','frostAmmoConsume','frostChillApply','frostConeEnemies',
  'frostShotPreview','chainLightning','electricChainTargets','voltChargeCell','wildBladePoisonAdd',
  'wildDartPoisonAdd','wildPoisonTypeCount','wildAllPoisonTotal','evImpact','evArmorSet','evMastery','baChallengeAttacker']);
 assert.equal(shape.length,565);
 assert.deepEqual(new Set(shape.filter(([key])=>additions.has(key)).map(([key])=>key)),additions);
 const original=shape.filter(([key])=>!additions.has(key));
 const hash=crypto.createHash('sha256').update(JSON.stringify(original)).digest('hex');
 assert.equal(original.length,543);
 assert.equal(hash,'e029041abf2d6fb19ab7f8aeba25c0b77d8c4505e423a01e70dcec48ce14738f');
 console.log('EQUIVALENCIA75',shape.length,hash);
 } finally { Math.random = previousRandom; }
});

test("combat-queries-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'),crypto=require('node:crypto');
 const entries=[],rolls=[];
 const original=Math.random;
 Math.random=()=>{rolls.push(0.5);return 0.5};
 try{
  for(const cls of Object.keys(session.C)){
   const choices=cls==='conjurador'?[['fire'],['water','earth'],['fire','air','water','tempestSpec']]:[[]];
   for(const talents of choices){
    const p={id:'p0',name:'Ada',cls,level:10,attrs:[6,5,5,5,5,5,5,5,5,5],
     weapon:session.defaultWeapon({cls}),gear:{armor:1,relics:[]},offhand:'none',talents:[...talents],
     learned:{},hp:20,fv:12,actions:3,attacks:0,saves:0,armor:0,armorDur:0,
     used:{},talTurn:{},pain:{},inventory:{stone:2,knife:2,gel:2},conjured:{},
     relicBattle:{},relicTurn:{},x:1,y:1};
    const q={...structuredClone(p),id:'p1',x:3,y:2};
    const e={id:'e0',name:'Objetivo',hp:30,max:30,range:2,mobility50:2,x:5,y:2,armor:0};
    session.state={party:[p,q],enemies:[e],fam:[],walls:[{x:2,y:1},{x:4,y:2}],phase:'battle',
     order:['p0','p1','e0'],active:0,stage:0,round:1,traits:[],log:[],airZones:[],geysers:[],
     relicInventory:[],progressionVersion:1,items:{gel:2},stock:{armor:[0,1]}};
    for(const k of session.skillPool(p))if(session.S[k]&&!k.startsWith('rad'))p.learned[k]=Math.min(3,session.maxSkill26(k));
    for(const scenario of ['normal','root','subtle','path','burrow','slow','exhausted']){
     delete p.subtle;delete p.evPath;delete p.burrow;delete e.root;delete e.surfSlow;delete e.airDaze;
     p.fv=12;p.actions=3;
     if(scenario==='root')e.root=1;
     if(scenario==='subtle')p.subtle=1;
     if(scenario==='path')p.evPath=1;
     if(scenario==='burrow')p.burrow={ready:true};
     if(scenario==='slow'){e.surfSlow=1;e.airDaze=1}
     if(scenario==='exhausted'){p.fv=0;p.actions=0}
     const before=structuredClone(session.state);
     const skills=session.availableSkills(p);
     entries.push([cls,talents,scenario,skills,
      [...new Set(['hit','move',...session.skillPool(p).filter(k=>!k.startsWith('rad')),...skills])].map(k=>[k,...[1,2,3].map(n=>session.abilityRange(p,k,n))]),
      session.pendingReserved(p),session.reachable(p,2),session.reachable(e,session.enemyMove(e)),session.enemyRange(e),session.enemyMove(e),
      session.chooseEnemyTarget(e,[p,q])?.id,session.chooseEnemyTarget(e,[q,p])?.id,
      before,structuredClone(session.state)]);
    }
   }
  }
  // Furia, Invocar dragón, Golpe de Aura y los rangos del Místico cambian cuatro clases; las demás consultas coinciden con la referencia previa.
  const unchanged=entries.filter(x=>!['aruspice','conjurador','barbaro','mistico'].includes(x[0]));
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(unchanged)).digest('hex'),'fc9e0308931dbf54361dbc7b71dd0b5f1df70cd776a6be5b6b977909c4d5aec3');
  const hash=crypto.createHash('sha256').update(JSON.stringify(entries)).digest('hex');
  assert.deepEqual({entries:entries.length,randomCalls:rolls.length,hash},{
   entries:63,randomCalls:0,hash:'1954322d58a35082fda43c1e5a4f9801ecc2a58e5f52c540b8c17d71aedc812e'
  });
  console.log('Fase 7.2: 63 escenarios de consultas de combate: referencia actualizada OK');
 }finally{Math.random=original}
 } finally { Math.random = previousRandom; }
});

test("damage-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert = require('node:assert/strict');
 const crypto = require('node:crypto');
 const originalRandom = Math.random;
 const rolls = [], snapshots = [];
 let seed = 1933;
 const clone = value => JSON.parse(JSON.stringify(value));
 const hash = value => crypto.createHash('sha256')
  .update(JSON.stringify(value)).digest('hex');

 Math.random = () => {
  seed = seed * 16807 % 2147483647;
  const roll = seed / 2147483647;
  rolls.push(roll);
  return roll;
 };

 function hero(id, cls, x, talents = []) {
  return {
   id,name:id,cls,attrs:[5,5,5,5,5,5,5,5,5,5],
   level:10,hp:12,fv:12,
   actions:4,attacks:0,weapon:0,armor:0,armorDur:0,
   offhand:'none',gear:{armor:0,relics:[]},
   talents,learned:{},inventory:{stone:1},
   used:{},talTurn:{},pain:{},saves:0,x,y:1,
   relicBattle:{},relicTurn:{}
  };
 }

 function fixture(cls) {
  const p = hero('p0',cls,1);
  const m = hero('p1','mistico',2);
  const e = {
   id:'e0',name:'Enemigo',hp:12,max:12,
   range:1,x:3,y:1,armor:0,armorDur:0
  };
  const guard = {
   id:'e1',name:'Guardia',hp:12,max:12,
   range:1,x:3,y:2,armor:0,armorDur:0
  };
  session.state = {
   party:[p,m],order:['p0','p1'],active:0,
   phase:'battle',practice:true,
   enemies:[e,guard],fam:[],walls:[],airZones:[],
   geysers:[],log:[],stage:1,round:1,
   relicInventory:[],progressionVersion:1,traits:[]
  };
  return {p,m,e,guard};
 }

 const cases = {
  normal(t) {},
  armor(t) {
   Object.assign(t,{armor:3,armorDur:1});
  },
  saves(t) {
   Object.assign(t,{saves:1,initiative53:true});
  },
  shield(t) {
   Object.assign(t,{shield:3,earthFort:2});
  },
  suit(t) {
   t.suit37={hp:4};
  },
  evShield(t) {
   t.evShield={owner:'p0',prot:2,dur:1,max:1};
  },
  immunity(t) {
   t.divine31=true;
  },
  burrow(t) {
   t.burrow={ready:true};
  },
  nearDeath(t) {
   t.hp=1;
  },
  stacked(t) {
   Object.assign(t,{
    armor:2,armorDur:1,saves:1,initiative53:true,
    shield:2,earthFort:1,
    evShield:{owner:'p0',prot:2,dur:2,max:2}
   });
  },
  radBear(t) {
   if(t.id.startsWith('e')) t.rad61={form:'bear'};
  },
  enemyShield(t) {
   if(t.id.startsWith('e')) t.shield62=2;
  },
  enemySafe(t) {
   if(t.id.startsWith('e')) t.safe62=true;
  },
  weakMagic(t,p,m,e) {
   session.normContext=e;
   e.normWeak={p1:2};
  },
  link(t,p,m) {
   m.talents=['ecoGuard2'];
   m.copyAlly=p.id;
  },
  retribution(t,p,m,e) {
   if(t===p){
    p.talents=['ecoReturn2'];
    p.copyEnemy={id:e.id};
   }
  },
  relics(t,p) {
   if(t===p){
    session.state.relicInventory=[
     {id:'r0',key:'heart'},
     {id:'r1',key:'persistenceRing'}
    ];
    p.gear.relics=['r0','r1'];
    p.hp=2;
    p.fv=0;
   }
  },
  arcanist(t) {
   if(t.id.startsWith('e')) t.acSheep=true;
  },
  periodic(t) {
   session.wildPeriodic=true;
   session.evPeriodic=true;
  }
 };

 try {
  for(const cls of Object.keys(session.C)) {

   for(const side of ['hero','enemy']) {
    for(const [name,setup] of Object.entries(cases)) {
     for(const amount of [0,1,4,12,25]) {
      for(const ignore of [0,2]) {
       const {p,m,e,guard}=fixture(cls);
       const t=side==='hero'?p:e;
       const start=rolls.length;

       try {
        setup(t,p,m,e,guard);

        const first=session.damage(t,amount,ignore);
        const second=session.damage(t,amount,ignore);

        assert(
         Number.isFinite(first)&&Number.isFinite(second),
         name
        );

        snapshots.push({
         cls,side,name,amount,ignore,first,second,
         rolls:rolls.length-start,
         state:clone(session.state)
        });
       } finally {
        session.normContext=null;
        session.wildPeriodic=false;
        session.evPeriodic=false;
       }
      }
     }
    }
   }

   for(const side of ['hero','enemy']) {
    for(const amount of [0,1,4,25]) {
     for(const scenario of [
      'normal','blocked','rejuvenated','dead','parasite'
     ]) {
      const {p,m,e}=fixture(cls);
      const t=side==='hero'?p:e;

      t.hp=3;

      if(scenario==='blocked')t.normHeal={p1:3};
      if(scenario==='rejuvenated')t.rejuv=[{},{}];
      if(scenario==='dead')t.hp=0;

      if(scenario==='parasite'){
       m.talents=['ecoParasite2'];
       m.copyEnemy={id:e.id};
       m.hp=1;
      }

      const start=rolls.length;
      const healed=session.restore(t,amount);

      assert(Number.isFinite(healed),scenario);

      snapshots.push({
       cls,side,scenario,amount,healed,
       rolls:rolls.length-start,
       state:clone(session.state)
      });
     }
    }
   }
  }

  for(const talent of ['wildHatch','wildHatch2']) {
   for(let i=0;i<20;i++) {
    const {p,e}=fixture('conjurador');

    p.talents=['wild',talent,'wildSpread'];
    e.hp=1;
    e.wildPoison={p0:{count:2,power:2}};

    const start=rolls.length;

    session.wildEndEffects(e);

    snapshots.push({
     talent,i,
     rolls:rolls.length-start,
     state:clone(session.state)
    });
   }
  }

  const result={
   snapshots:snapshots.length,
   randomCalls:rolls.length,
   randomHash:hash(rolls),
   stateHash:hash(snapshots)
  };

  console.log('EQUIVALENCIA33',JSON.stringify(result));

  assert.equal(result.snapshots,2980);
  assert.equal(result.randomCalls,40);

  assert.equal(
   result.randomHash,
   '269943e246e966293d8b08f3000c5bc82f55654a13c9480551380a7505c1ffbf'
  );

  assert.equal(
   result.stateHash,
   '0d97cabfbf21079cf8ec54657e2d400ae82b220efb396c530807c5b271e27915'
  );

  assert.equal(hash(snapshots.filter(s=>s.cls!=='evocador')),'043c4c017aa2e2a1f6094fcbba0c46bdaac3e1e0ae9cb91e7b9125bd16ef9908');
  console.log(
   '2980 estados de daño con el nuevo balance y 40 tiradas OK'
  );

 } finally {
  Math.random=originalRandom;
 }
 } finally { Math.random = previousRandom; }
});

test("effects-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert = require('node:assert/strict');
 const crypto = require('node:crypto');
 const originalRandom = Math.random;
 const rolls = [], snapshots = [];
 let seed = 1934;
 const clone = value => JSON.parse(JSON.stringify(value));
 const hash = value => crypto.createHash('sha256')
  .update(JSON.stringify(value)).digest('hex');
 Math.random = () => {
  seed = seed * 16807 % 2147483647;
  const roll = seed / 2147483647;
  rolls.push(roll);
  return roll;
 };

 function hero(id, cls, x, talents = []) {
  return {
   id,name:id,cls,attrs:[5,5,5,5,5,5,5,5,5,5],
   level:10,hp:40,fv:8,actions:4,attacks:0,
   weapon:0,armor:0,armorDur:0,offhand:'none',
   gear:{armor:0,relics:[]},talents,learned:{},
   inventory:{stone:1},used:{},talTurn:{},pain:{},
   saves:0,x,y:1,relicBattle:{},relicTurn:{}
  };
 }
 function fixture(cls,hp,talents=[]) {
  const p=hero('p0',cls,1,talents);
  const a=hero('p1','mistico',2);
  const e={id:'e0',name:'Enemigo',hp,max:40,
   x:3,y:1,armor:0,armorDur:0,range:1};
  const b={id:'e1',name:'Vecino',hp:40,max:40,
   x:3,y:2,armor:0,armorDur:0,range:1};
  session.state={party:[p,a],order:['p0','p1'],active:0,
   phase:'battle',practice:true,enemies:[e,b],
   fam:[],walls:[],airZones:[],geysers:[],log:[],
   stage:1,round:1,relicInventory:[],
   progressionVersion:1,traits:[]};
  return {p,a,e,b};
 }
 function record(label, result=null) {
  snapshots.push({label,result,state:clone(session.state)});
 }
 const enemyCases={
  empty(e){},
  fire(e){ e.immolation={p0:2,p1:{damage:3,turns:2}};
   e.ignition={p0:{damage:1,turns:1}}; },
  radiant(e){e.bleedTurns=2;e.bindingVines={p0:2,p1:1};
   e.briarFire={p0:{power:2,turns:2}};
   e.claws={p0:{count:2,level:2}};
   e.greatClaws={p1:{count:1,level:1}};},
  poison(e){e.wildPoison={p0:{count:2,power:1}};
   e.wildParasite={damage:2};},
  spirit(e){e.evCrystal={owner:'p0',count:2,cap:3};
   e.evPrison={p0:{damage:2,turns:2}};
   e.evTear={p0:{damage:1,turns:2,hits:1}};
   e.evChill={damage:1};e.evLance=true;},
  physical(e){e.baRends={p0:{n:2,turns:3}};
   e.burn44={p0:{n:1,left:2}};
   e.edgeBleed40={owner:'p0',n:1,turns:2};
   e.disarmed26=true;e.baChallenge={id:'p0',turns:2};
   e.inhibit44=2;e.sealed=2;e.airDaze=2;e.airWeak=2;},
  gravity(e){e.acGravity={x:2,y:1,travel:2,damage:2,still:1};},
  mixed(e){for(const [k,fn] of Object.entries(enemyCases))
   if(k!=='mixed')fn(e);}
 };
 try {
  for(const cls of Object.keys(session.C)) {
   for(const hp of [0,1,7,40]) {
    for(const [name,setup] of Object.entries(enemyCases)) {
     const {e}=fixture(cls,hp);
     setup(e);
     for(let turn=0;turn<3;turn++){
      session.clawEnd(e);
      record([cls,hp,name,turn]);
     }
    }
   }
   for(const hp of [0,1,7,40]) {
    for(const mode of ['normal','inmune','salvamento']) {
     const {p}=fixture(cls,40);
     p.hp=hp;
     if(mode==='inmune')p.divine31=true;
     if(mode==='salvamento')p.saves=1;
     session.burn63(p,2);
     session.venom63(p,{ai62:{talent:'Toxicidad',rank:2}});
     Object.assign(p,{parasite63:{id:'e0',left:2},
      break62:2,armor:2,armorDur:2,prison62:2,
      numb62:6,heavy62:1,stunned62:1,progress63:2,
      mute62:2,disarm62:1,taunt62:'e0',lock62:'e0'});
     for(let turn=0;turn<3;turn++){
      session.beginHero62(p);record([cls,hp,mode,turn,'inicio']);
      session.endHero62(p);record([cls,hp,mode,turn,'fin']);
     }
    }
   }
  }
  for(const side of ['hero','enemy']) {
   for(const mode of ['default','all','legacy','selected']) {
    const {p,a,e}=fixture('conjurador',40,
     ['normality','normPurify','normRestore']);
    const t=side==='hero'?a:e;
    enemyCases.mixed(t);
    Object.assign(t,{root:2,normRootMagic:true,
     normHeal:{p0:2,p1:3},normNull:{p0:1},
     normInterf:{p1:2},shield:4,thorns:{p0:1},
     distortionMarks:2,distSources:['p0','p0']});
    const options=session.normEffectOptions(t,side==='hero')
     .map(({k,label})=>({k,label}));
    const keys=mode==='all'?options.map(o=>o.k):
     mode==='selected'?options.filter((_,i)=>i%2===0).map(o=>o.k):undefined;
    const result=mode==='legacy'?session.conjPurge(t):session.normPurge(p,t,keys);
    record([side,mode],{options,result});
   }
  }
  for(const talent of [[],['renew'],['renew','renew2']]){
   const {p,a}=fixture('aruspice',40,talent);
   a.hp=3;
   session.addRejuv(p,a,2);session.addRejuv(a,a);
   for(let i=0;i<3;i++)session.addRenew(p,a);
   record(['renew',talent,'aplicar']);
   session.renewEnd(a);record(['renew',talent,'resolver']);
   session.expireRejuv(p);record(['renew',talent,'expirar']);
  }
  const result={snapshots:snapshots.length,randomCalls:rolls.length,
   randomHash:hash(rolls),stateHash:hash(snapshots)};
  console.log('EQUIVALENCIA34',JSON.stringify(result));
  assert.equal(result.snapshots,1193);
  assert.equal(result.randomCalls,0);
  assert.equal(result.randomHash,
   '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945');
  assert.equal(result.stateHash,
   'd3af5cb662ee8726c933671009cccb9f26f314f83bfdb3fcf62fb8ed7c83733c');
  assert.equal(hash(snapshots.filter(s=>s.label[0]!=='evocador')),'ae16e3696f7044da381b891fb15d4c44742eadc01fb514ccb829ed5a5b33150f');
  console.log('Fase 3.4: 1193 efectos, 1025 casos con otros lanzadores, referencia actualizada OK');
 }finally{
  Math.random=originalRandom;
 }
 } finally { Math.random = previousRandom; }
});

test("enemy-support-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const original=Math.random, rolls=[], trace=[];
 let seed=1964;
 Math.random=()=>{seed=seed*16807%2147483647;const v=seed/2147483647;rolls.push(v);return v};
 const capture=(label,value)=>trace.push([label,value,structuredClone(session.state)]);
 try{
  session.draft=[{name:'Ada',cls:'barbaro',attrs:[5,0,0,0,0,0,0,0,0,0],level:1,portrait:1,
   weapon:0,gear:{armor:1},offhand:'none',learned:{charge:1},talents:['baIra']}];
  session.start();session.newEncounter();
  session.state.enemies=[];session.state.walls=[];
  const p=session.state.party[0];
  Object.assign(p,{hp:200,x:1,y:1,armor:1,armorDur:10,saves:0,shield:0});
  function enemy(cls,role,x,y){
   const e={id:'e'+session.state.enemies.length,x,y,...session.profile50(role,cls),aberration:true};
   session.generate52(e,15);session.state.enemies.push(e);return e;
  }
  const b=enemy('barbaro','duelista',2,1),a=enemy('arcanista','zahori',5,4),
   h=enemy('encantador','auxiliar',5,5),r=enemy('aruspice','devastador',3,1),
   m=enemy('conjurador','auxiliar',7,7);
  session.init57();session.order51();
  capture('initiative',session.aura57());
  b.fv=0;capture('exhaustion',session.aura57());b.fv=5;capture('still exhausted',session.aura57());
  session.start57(a);capture('stars');
  for(let i=0;i<3;i++){session.start57(h);capture('enchant '+i)}
  r.hp=Math.floor(r.max/2);session.start57(r);capture('radiance',session.bonus61(r));
  session.impact61(r,p,'scratch',3);capture('impact');
  capture('hit',session.hit62(b,p,3,false,true));
  session.after62(b,p,1);capture('after');
  for(let i=0;i<3;i++){session.crystal62(p);capture('crystal '+i)}
  m.fv=30;
  for(const kind of ['demon','head','bug'])capture(kind,session.spawn63(m,kind));
  m.fv=0;session.start63(m);capture('summon upkeep');
  h.ai62.mine={x:p.x,y:p.y,trigger:1,radius:1,power:1};session.mine62(p);capture('mine');
  h.device62={ammo:1,power:2};h.x=2;h.y=2;session.device62(h);capture('device');
  session.step62(p,h,true,1);capture('step');
  b.critEvery44=2;b.progress44=0;
  capture('critical 1',session.critical52(b,3));capture('critical 2',session.critical52(b,3));
  assert.ok(trace.length>=20);
  const digest=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
  assert.deepEqual({entries:trace.length,randomCalls:rolls.length,stateHash:digest(trace),randomHash:digest(rolls)},{
   entries:23,randomCalls:97,
   stateHash:'f2ec4540b12ddb32f98ff856b227b6faafbe4c918e15d4f211c3315fbce7196f',
   randomHash:'ceb314b06278c401d8b07355433fc4ad49e6cf0726bb1610578f8372e502d8d7'
  });
  console.log('Fase 6.4: 23 estados y 97 tiradas de apoyo enemigo idénticos a 6.3 OK');
 }finally{Math.random=original}
 } finally { Math.random = previousRandom; }
});

test("relic-combat-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const original=Math.random, rolls=[], trace=[], saves=[];
 let seed=1966;
 Math.random=()=>{
  seed=seed*16807%2147483647;
  const value=seed/2147483647;
  rolls.push(value);
  return value;
 };
 session.render=()=>{};
 session.save=()=>{saves.push(structuredClone(session.state));return true};
 const capture=(label,value)=>trace.push([label,value,structuredClone(session.state)]);
 function fixture(keys,cls='barbaro'){
  const p={id:'p0',name:'Ada',cls,attrs:[5,5,5,5,5,5,5,5,5,5],level:10,
   hp:6,fv:12,actions:4,attacks:0,weapon:0,armor:0,armorDur:0,
   gear:{armor:0,relics:[]},offhand:'none',talents:[],learned:{charge:1,baShock:1,shout:1,prepare:1,acGather:1},
   inventory:{stone:2,knife:2},used:{},talTurn:{},pain:{},saves:0,x:1,y:1,relicBattle:{},relicTurn:{}};
  const items=keys.map((key,i)=>({id:'relic-'+i,key}));
  p.gear.relics=items.map(r=>r.id);
  const target={id:'e0',name:'Objetivo',hp:100,max:100,range:1,x:2,y:1,armor:0};
  const other={id:'e1',name:'Segundo',hp:100,max:100,range:1,x:1,y:2,armor:0};
  session.state={party:[p],order:['p0'],active:0,phase:'battle',practice:true,enemies:[target,other],
   fam:[],walls:[],airZones:[],geysers:[],log:[],stage:0,round:1,relicInventory:items,progressionVersion:1,traits:[]};
  return {p,target,other};
 }
 try{
  {
   const {p,target}=fixture(['starFragment','crackedHourglass','destinyFeather','silentEye','boneDagger','raiderClaw']);
   session.emitRelicEvent('start_turn',{p});
   capture('start turn');
   session.selected='hit';session.act(8,8);capture('invalid attack');
   assert(session.valid(p,'hit',target.x,target.y));session.act(target.x,target.y);capture('first hit');
   assert(p.relicBattle.firstAttack);
   session.selected='throwStone';assert(session.valid(p,session.selected,target.x,target.y));session.act(target.x,target.y);capture('throw');
   p.actions=0;session.selected='move';assert(session.valid(p,session.selected,2,2));session.act(2,2);capture('free move');
  }
  {
   const {p,target}=fixture(['heart','heartShadow','persistenceRing','serenityStone','beggarCore']);
   p.hp=Math.floor(session.getStats(p).hp/2)+1;p.fv=0;
   capture('enemy damage',session.normEnemyDamage(target,p,2,false));
   capture('rest',session.restAction());
   session.selected='relicDrain';assert(session.valid(p,session.selected,target.x,target.y));session.act(target.x,target.y);capture('drain');
   p.hp=1;capture('lethal',session.damage(p,20));assert.equal(p.hp,1);
   capture('second lethal',session.damage(p,20));assert.equal(p.hp,0);
  }
  {
   const {p,target}=fixture(['destinyFeather','silentEye','duelistBracer'],'arcanista');
   p.casting='acCarve';
   capture('arcane hit',session.acHit(p,target,2,{melee:true}));
   target.hp=1;
   capture('arcane defeat',session.acHit(p,target,10,{forced:true}));
   capture('final');
  }
  const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const result={entries:trace.length,randomCalls:rolls.length,stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(saves)};
  assert.deepEqual(result,{
   entries:13,randomCalls:1,
   stateHash:'dce32c09a54c92821a154e12c4d141be04a63d87cdea62e26e2c6609f46df07b',
   randomHash:'2ed5490c2dfefb14078370b27b14f09ff35b8152b6a4582cf999b6ae7c9a3519',
   saveHash:'18cae1de6a6869eb776fe30a5050822a95e6bdb9a3380aefa1cf935c25348316'
  });
  console.log('13 estados, 1 tirada y guardados de reliquias con el nuevo balance OK');
 }finally{Math.random=original}
 } finally { Math.random = previousRandom; }
});

test("skill-text-equivalence", () => {
 const session = createCombatSession();
 const previousRandom = Math.random;
 try {
 const assert=require('node:assert/strict'), crypto=require('node:crypto');
 const entries=[], states=[], random=[];
 const original=Math.random;
 let seed=1968;
 Math.random=()=>{seed=seed*16807%2147483647;const value=seed/2147483647;random.push(value);return value};
 try{
  for(const cls of Object.keys(session.C)){
   for(const n of [1,3,5]){
    const p={id:'p0',name:'Ada',cls,attrs:[5,5,5,5,5,5,5,5,5,5],
     level:10,weapon:0,hp:20,fv:12,actions:4,attacks:0,armor:0,armorDur:0,
     gear:{armor:1,relics:[]},offhand:'none',talents:cls==='conjurador'?
      ['fire','air','water','earth','wild','normality','distortion','tempestSpec']:[],
     learned:{},inventory:{stone:2,knife:2,gel:2},conjured:{conjknives:[3]},
     used:{},talTurn:{},pain:{},saves:0,x:1,y:1};
    session.state={party:[p],order:['p0'],active:0,phase:'battle',enemies:[],fam:[],walls:[],
     log:[],stage:0,round:1,airZones:[],geysers:[],acZones:[],items:{gel:2}};
    const keys=[...new Set([...session.skillPool(p).filter(k=>!k.startsWith('rad')),'move','hit','rest','throwStone','throwKnife','throwConj','gel'])];
    for(const k of keys)if(session.S[k])p.learned[k]=n;
    for(const k of keys.filter(k=>session.S[k])){
     entries.push([cls,n,k,session.skillDef(p,k),session.skillDescription(p,k),session.skillDescription(p,k,n)]);
    }
    states.push(structuredClone(session.state));
    p.physical59=1;p.daze62=1;
    for(const k of ['move','hit','throwStone','throwKnife'])entries.push([cls,n,'modified',k,session.skillDef(p,k)]);
    if(cls==='aruspice'){
     for(const form of ['tiger','wolf','bear']){
      p[form]=true;entries.push([cls,n,form,session.skillDef(p,'hit'),session.skillDef(p,'move')]);delete p[form];
     }
    }
    states.push(structuredClone(session.state));
   }
  }
  const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const unchanged=cls=>!["arcanista","barbaro","conjurador","evocador"].includes(cls);
  // El resto de textos conserva exactamente la referencia anterior al Poder del sacrificio.
  const radiancePowerTexts=new Set('spiral heal lash wounds scratch vine bindVines tearFlesh rejuvenate expiation penance seed flower corona bloodcorrupt wolf'.split(' '));
  const unaffectedText=x=>x[0]!=='barbaro'&&!(x[0]==='mistico'&&['link','imitate'].includes(x[2]))&&!(x[0]==='encantador'&&['pulse','enIntense','enCharged','enTime'].includes(x[2]))&&!(x[0]==='aruspice'&&radiancePowerTexts.has(x[2]))&&!(x[0]==='arcanista'&&['acTransfusion','acVolley'].includes(x[2]));
  assert.equal(digest(entries.filter(unaffectedText)),"ce2cf933d6a6d96175afc7fa782b6cae6e4a7d0ed36a185da3bab344d266492c");
  assert.equal(digest(states.filter(s=>unchanged(s.party[0].cls))),"c1b6ce5df1685c5c033a71a845ac1166360468b78c5be95eddba566175f288b4");
  const result={entries:entries.length,randomCalls:random.length,textHash:digest(entries),stateHash:digest(states),randomHash:digest(random)};
  assert.deepEqual(result,{
   entries:891,randomCalls:0,
   textHash:'9ee15dd2242366dec97d8bac769ce44bf5e65d8606df957f13cb9e91994bef24',
   stateHash:'e2d4acfc81d86f19e14c8acd17e28fb7fda5250dbbce5ab4ea56c473aec2552b',
   randomHash:'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945'
  });
  console.log('Fase 6.8: 891 consultas de habilidades: clases ajenas al rediseño y ausencia de tiradas OK');
 }finally{Math.random=original}
 } finally { Math.random = previousRandom; }
});
