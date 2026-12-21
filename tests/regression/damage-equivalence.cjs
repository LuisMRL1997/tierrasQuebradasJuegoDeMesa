module.exports = function equivalenciaDano33() {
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
  state = {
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
   normContext=e;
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
    state.relicInventory=[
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
   wildPeriodic=true;
   evPeriodic=true;
  }
 };

 try {
  for(const cls of Object.keys(C)) {

   for(const side of ['hero','enemy']) {
    for(const [name,setup] of Object.entries(cases)) {
     for(const amount of [0,1,4,12,25]) {
      for(const ignore of [0,2]) {
       const {p,m,e,guard}=fixture(cls);
       const t=side==='hero'?p:e;
       const start=rolls.length;

       try {
        setup(t,p,m,e,guard);

        const first=damage(t,amount,ignore);
        const second=damage(t,amount,ignore);

        assert(
         Number.isFinite(first)&&Number.isFinite(second),
         name
        );

        snapshots.push({
         cls,side,name,amount,ignore,first,second,
         rolls:rolls.length-start,
         state:clone(state)
        });
       } finally {
        normContext=null;
        wildPeriodic=false;
        evPeriodic=false;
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
      const healed=restore(t,amount);

      assert(Number.isFinite(healed),scenario);

      snapshots.push({
       cls,side,scenario,amount,healed,
       rolls:rolls.length-start,
       state:clone(state)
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

    wildEndEffects(e);

    snapshots.push({
     talent,i,
     rolls:rolls.length-start,
     state:clone(state)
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
   'bf679820043778338dd2dda84d218e7a5f402dffabf272e2a934554eb9c0df8b'
  );

  console.log(
   'Fase 3.3: dano y curacion, 2980 estados y 40 tiradas identicas a 3.2 OK'
  );

 } finally {
  Math.random=originalRandom;
 }
};