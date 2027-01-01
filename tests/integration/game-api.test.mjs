import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const EXPECTED_ACTION_EQUIVALENCE = {
  entries:37,randomCalls:26,
  stateHash:'edd43216a3c0dde7939bcb2dc959dcc03639eb596b9c0cde2ed6fd721d93ebbe',
  randomHash:'6413eeff220b172971c357e90850772f3b58edd94b6dbfc23e2a32b819c86675',
  saveHash:'8a980b211ca4b3b24c22fc6220a4c4708b9cc41dba60d2699f1037c2afc71ffe'
};
import {createGame, startApp} from '../../js/game.mjs';

import {fixture} from '../helpers/game-fixture.mjs';
import {PROGRESSION_METADATA} from '../../js/data/progression-metadata.mjs';

function legacyEchoFixture(f) {
  f.platform.progressionMetadata={...PROGRESSION_METADATA,talents:{
    ...PROGRESSION_METADATA.talents,
    ...Object.fromEntries(['ecoSelf','ecoAdapt','ecoUsurp'].map(key=>[key,{level:1}]))
  }};
  return f;
}

test('el motor real puede crearse sin navegador y protege acciones sin partida', () => {
  const game = createGame({});
  assert.equal(game.snapshot(),null);
  assert.equal(game.save(),false);
  assert.equal(game.selectAction('hit'),false);
  assert.equal(game.canTarget(0,0),false);
  assert.doesNotThrow(()=>game.act(0,0));
  assert.doesNotThrow(()=>game.endTurn());
  assert.equal(game.snapshot(),null);
  assert.ok(Object.isFrozen(game));
});

test('dos instancias reales conservan borradores y navegación independientes', () => {
  const a=fixture(), b=fixture();
  const first=startApp(a.services,a.platform);
  const second=createGame(b.platform);
  second.mount(b.services);
  assert.equal(first.status().creating,false);
  a.library.create();
  assert.equal(first.status().creating,true);
  assert.equal(second.status().creating,false);
  b.library.create();
  a.creator.party[0].name='Ada';
  assert.equal(b.creator.party[0].name,'Aprendiz');
  a.document.querySelector('#rulesBtn').onclick();
  assert.equal(first.status().mode,'rules');
  assert.equal(second.status().mode,'setup');
  a.document.querySelector('#rulesBtn').onclick();
  assert.equal(first.status().mode,'setup');
  a.document.querySelector('#homeBtn').onclick();
  assert.equal(first.status().creating,true);
  // Aceptar salir solo afecta a esta sesión.
  a.acceptExit();
  a.document.querySelector('#homeBtn').onclick();
  assert.equal(first.status().creating,false);
  assert.equal(second.status().creating,true);
});

test('crear una campaña real expone una copia del estado, no el estado mutable', () => {
  const f=fixture();
  const game=startApp(f.services,f.platform);
  f.library.create();
  Object.assign(f.creator.party[0],{
    name:'Ada',attrs:[5,0,0,0,0,0,0,0,0,0],
    learned:{charge:1},talents:['baIra']
  });
  f.creator.start();
  const snapshot=game.snapshot();
  assert.equal(snapshot.phase,'camp');
  assert.equal(snapshot.party[0].name,'Ada');
  snapshot.party[0].name='Alterado';
  assert.equal(game.snapshot().party[0].name,'Ada');
  assert.equal(game.save(),true);
  assert.equal(f.calls.at(-1)[1].party[0].name,'Ada');
});

test('la API real selecciona movimiento válido y rechaza coordenadas ajenas al tablero', () => {
  const originalRandom=Math.random;
  let seed=891733;
  Math.random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  try{
    const f=fixture();
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{
      name:'Ada',attrs:[5,0,0,0,0,0,0,0,0,0],
      learned:{charge:1},talents:['baIra']
    });
    f.creator.start();
    f.document.querySelector('#go').onclick();
    assert.equal(game.status().mode,'battle');
    assert.equal(game.selectAction('nonexistent'),false);
    assert.equal(game.selectAction('move'),true);
    assert.equal(game.canTarget(-1,0),false);
    assert.equal(game.canTarget(1.5,2),false);
    const before=game.snapshot();
    game.act(-1,0);
    assert.deepEqual(game.snapshot(),before);
    let target;
    for(let y=0;y<10&&!target;y++)for(let x=0;x<10&&!target;x++)if(game.canTarget(x,y))target=[x,y];
    assert.ok(target);
    game.act(...target);
    const after=game.snapshot();
    assert.deepEqual([after.party[0].x,after.party[0].y],target);
    assert.ok(after.party[0].actions<before.party[0].actions);
  }finally{Math.random=originalRandom}
});

// Huella tomada ejecutando esta misma secuencia sobre el motor de la fase 4.6.
test('equivalencia 5.1: objetivos, estados, guardados y azar del combate real', () => {
  const f=fixture();
  const originalRandom=Math.random;
  let seed=891733;
  const rolls=[],trace=[];
  Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
  };
  try {
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{
      name:'Ada',attrs:[5,0,0,0,0,0,0,0,0,0],
      learned:{charge:1},talents:['baIra']
    });
    f.creator.add();
    Object.assign(f.creator.party[1],{
      name:'Luz',cls:'aruspice',attrs:[0,0,5,0,0,0,0,0,0,0],
      learned:{heal:1},talents:['wildAruspice']
    });
    f.creator.refresh();
    f.creator.start();
    assert.equal(game.snapshot().party.length,2);
    f.document.querySelector('#go').onclick();
    const acted=[];
    for(let i=0;i<18&&game.status().mode==='battle';i++){
      const state=game.snapshot();
      const p=state.party.find(p=>p.id===state.order[state.active]);
      let action=false;
      const actions=i===0?['move']:['hit','charge','throwStone','move','heal'];
      for(const key of actions){
        if(!game.selectAction(key)){
          trace.push([key,false]);
          continue;
        }
        const targets=[];
        for(let y=0;y<10;y++)for(let x=0;x<10;x++){
          if(game.canTarget(x,y))targets.push({x,y});
        }
        trace.push([key,targets,game.snapshot()]);
        if(!targets.length)continue;
        if(key==='move'){
          const enemy=state.enemies.find(e=>e.hp>0);
          const range=c=>Math.max(Math.abs(c.x-enemy.x),Math.abs(c.y-enemy.y));
          targets.sort((a,b)=>range(a)-range(b));
          if(range(targets[0])>=range(p))continue;
        }
        const {x,y}=targets[0];
        game.act(x,y);
        acted.push(key);
        trace.push([key,x,y,game.snapshot()]);
        action=true;
        break;
      }
      if(!action){
        game.endTurn();
        trace.push(['end',game.snapshot()]);
      }
    }
    assert.ok(acted.includes('move'));
    assert.ok(acted.some(k=>k==='hit'||k==='charge'||k==='throwStone'));
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result={entries:trace.length,randomCalls:rolls.length,
      stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
    assert.deepEqual(result,EXPECTED_ACTION_EQUIVALENCE);
  } finally {Math.random=originalRandom}
});

// Huella tomada ejecutando esta misma secuencia sobre el motor de la fase 5.1.
test('equivalencia 5.2: combate de bárbaro y encantador', () => {
  const f=fixture();
  const originalRandom=Math.random;
  let seed=523731;
  const rolls=[],trace=[];
  Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
  };
  try {
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{
      name:'Ada',attrs:[5,0,0,0,0,0,0,0,0,0],
      learned:{charge:1},talents:['baIra']
    });
    f.creator.add();
    Object.assign(f.creator.party[1],{
      name:'Luz',cls:'encantador',weapon:3,attrs:[0,0,5,0,0,0,0,0,0,0],
      learned:{pulse:1},talents:['enRapid']
    });
    f.creator.refresh();
    f.creator.start();
    assert.equal(game.snapshot().party.length,2);
    f.document.querySelector('#go').onclick();
    const acted=[];
    for(let i=0;i<28&&game.status().mode==='battle';i++){
      const state=game.snapshot();
      const p=state.party.find(p=>p.id===state.order[state.active]);
      let action=false;
      const actions=i===0?['move']:['pulse','charge','hit','throwStone','move'];
      for(const key of actions){
        if(!game.selectAction(key)){
          trace.push([key,false]);
          continue;
        }
        const targets=[];
        for(let y=0;y<10;y++)for(let x=0;x<10;x++){
          if(game.canTarget(x,y))targets.push({x,y});
        }
        trace.push([key,targets,game.snapshot()]);
        if(!targets.length)continue;
        if(key==='move'){
          const enemy=state.enemies.find(e=>e.hp>0);
          const range=c=>Math.max(Math.abs(c.x-enemy.x),Math.abs(c.y-enemy.y));
          targets.sort((a,b)=>range(a)-range(b));
          if(range(targets[0])>=range(p))continue;
        }
        const {x,y}=targets[0];
        game.act(x,y);
        acted.push(key);
        trace.push([key,x,y,game.snapshot()]);
        action=true;
        break;
      }
      if(!action){
        game.endTurn();
        trace.push(['end',game.snapshot()]);
      }
    }
    assert.ok(acted.includes('move'));
    assert.ok(acted.some(k=>k==='hit'||k==='charge'||k==='throwStone'));
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result={entries:trace.length,randomCalls:rolls.length,
      stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
    assert.deepEqual(result,{
      // Los pulsos gastan arrojadizas y la pistola bonifica su daño y alcance: cambia el recorrido.
      entries:81,randomCalls:31,
      stateHash:'e36f782fd401c22e142879b6e9cf9130199c5d156093f0bd802ad569c6b61ee7',
      randomHash:'6a12d0be298a382a60da9ee17b957ff045f92350eec429390ea75f2814ce31c6',
      saveHash:'da068b21dae8ed803d69935a41d88fcfc5bd73feeefa3052587d65c3d1d06e5f'
    });
    assert.ok(acted.includes('pulse'));
  } finally {Math.random=originalRandom}
});

// Huella tomada ejecutando esta misma secuencia sobre el motor de la fase 5.2.
test('equivalencia 5.3: combate de Radiancia con Poder del sacrificio', () => {
  const f=fixture();
  const originalRandom=Math.random;
  let seed=537311;
  const rolls=[],trace=[];
  Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
  };
  try {
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{
      name:'Ada',cls:'aruspice',attrs:[0,0,1,0,4,0,0,0,0,0],
      learned:{spiral:1},talents:['blazing']
    });
    f.creator.add();
    Object.assign(f.creator.party[1],{
      name:'Luz',cls:'aruspice',attrs:[0,0,1,0,4,0,0,0,0,0],
      learned:{heal:1},talents:['wildAruspice']
    });
    f.creator.refresh();
    f.creator.start();
    assert.equal(game.snapshot().party.length,2);
    f.document.querySelector('#go').onclick();
    const acted=[];
    for(let i=0;i<28&&game.status().mode==='battle';i++){
      const state=game.snapshot();
      const p=state.party.find(p=>p.id===state.order[state.active]);
      let action=false;
      const actions=i===0?['move']:['spiral','heal','hit','move'];
      for(const key of actions){
        if(!game.selectAction(key)){
          trace.push([key,false]);
          continue;
        }
        const targets=[];
        for(let y=0;y<10;y++)for(let x=0;x<10;x++){
          if(game.canTarget(x,y))targets.push({x,y});
        }
        trace.push([key,targets,game.snapshot()]);
        if(!targets.length)continue;
        if(key==='heal'){
          const injured=targets.filter(q=>state.party.some(a=>a.x===q.x&&a.y===q.y&&a.hp<12));
          if(!injured.length)continue;
          targets.splice(0,targets.length,...injured);
        }
        if(key==='move'){
          const enemy=state.enemies.filter(e=>e.hp>0).sort((a,b)=>Math.max(Math.abs(a.x-p.x),Math.abs(a.y-p.y))-Math.max(Math.abs(b.x-p.x),Math.abs(b.y-p.y)))[0];
          const range=c=>Math.max(Math.abs(c.x-enemy.x),Math.abs(c.y-enemy.y));
          targets.sort((a,b)=>range(a)-range(b));
          if(range(targets[0])>=range(p))continue;
        }
        const {x,y}=targets[0];
        game.act(x,y);
        acted.push(key);
        trace.push([key,x,y,game.snapshot()]);
        action=true;
        break;
      }
      if(!action){
        game.endTurn();
        trace.push(['end',game.snapshot()]);
      }
    }
    assert.ok(acted.includes('move'));
    assert.ok(acted.includes('spiral'));
    assert.ok(acted.includes('heal'));
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result={entries:trace.length,randomCalls:rolls.length,
      stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
    assert.deepEqual(result,{
      // La nueva sanación y el poder por PS faltantes cambian la trayectoria del combate.
      entries:91,randomCalls:29,
      stateHash:'b43f1852b938feb9ec6c5b54fca35e2a0023a2838a8306d33d0e91f504c66eac',
      randomHash:'fe8a779ea1f9503d98194cb2b3021c72b5e51ca6b76cb75838ff282cad272c13',
      saveHash:'fcf7aabb07e7be443830c54fe7d310668e2d04abba4250d5ff399e012d4ec18b'
    });
  } finally {Math.random=originalRandom}
});

// Referencia capturada antes de extraer las escuelas de Barión (fase 5.3).
// Agua, Tierra y Wild obtienen el Guantelete del Coloso: se actualizaron solo
// los textos de recompensa en estado y guardado (+2 Pericia en vez de +2 Fuerza).
// Comparación con el catálogo anterior: 12 campos de texto por escuela; azar y demás estado idénticos.
const baryonReference={
  "fire": {
    "entries": 26,
    "randomCalls": 24,
    "stateHash": "e8fda6f2623a16b482ef3cd09eaf652b598297482f35e3cd8337e65dabe8210d",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "25fa9328d25af5432c8f9b985d718593045643683ad6ddaca660902d0d3ad4b8"
  },
  "air": {
    "entries": 48,
    "randomCalls": 29,
    "stateHash": "99b38e546d30e4c7a3937b935375b94ddf0bac531c144bc5ef1ff26b27f526b9",
    "randomHash": "8c688af3804dd821a8e957ade5b72b448965890c276ec313bd720eaac0bab09d",
    "saveHash": "3d4e9b4b36f89d5e54e1ebbbf6575e3f6b62610e19535cb737477094e7a15cfd"
  },
  "water": {
    "entries": 59,
    "randomCalls": 22,
    "stateHash": "62361a8cbb10084d0a36f277c96b583c5dd2292ad4b9e937b8ebe1be4349861a",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "d08c194301d39574a012a74b3294fae478cc24ab86b61529ca71dc93b906e71f"
  },
  "earth": {
    "entries": 53,
    "randomCalls": 22,
    "stateHash": "11a03f6f1e723ffd1d320b27142152bd94b7cbe82ed63aa93d9c9908b8518c19",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "fac4ced40a23ee8a3c499e3546548f22422e684687a317ee2bb6792d956d9870"
  },
  "wild": {
    "entries": 53,
    "randomCalls": 22,
    "stateHash": "9069602bc66918f27abb7f7a4c6a3306408389ebed17c6c1c612d99ef69159fc",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "c38f3b27e59e45892c6a4784ff7d9b590620debdc9def451cc4c9d571143d7b6"
  },
  "normality": {
    "entries": 53,
    "randomCalls": 24,
    "stateHash": "338c8284405299b39be6ebe5b40790a9ff2225adc3028be6d8bedf711f8df1ff",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "57bd463b09a4d8579c5479524150d6b3da3f13983b931fbe6fdaa88903a17fde"
  },
  "distortion": {
    "entries": 53,
    "randomCalls": 24,
    "stateHash": "2c1e4f74ca44f64e42befe58a140603653cbbd74fcfb31a678c8952610809540",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "2e799b045ba84f62def975e3658989afc4ace736c7356398ccf829b21d72d151"
  }
};
const baryonSchools=[
  ['fire','fireball'], ['air','vortex'], ['water','waterlash'],
  ['earth','stonehit'], ['wild','venomslash'], ['normality','protoray'],
  ['distortion','curse']
];
for(const [school,standard] of baryonSchools){
  test('equivalencia 5.4: Barión '+school,()=>{
    const f=fixture(), originalRandom=Math.random;
    let seed=741923;
    const rolls=[],trace=[],acted=[];
    Math.random=()=>{
      seed=seed*16807%2147483647;
      const value=seed/2147483647;
      rolls.push(value);
      return value;
    };
    try{
      const game=startApp(f.services,f.platform);
      f.library.create();
      Object.assign(f.creator.party[0],{
        name:'Zoe',cls:'conjurador',weapon:0,
        attrs:[0,0,1,0,4,0,0,0,0,0],
        learned:{summon:1},talents:[school]
      });
      f.creator.refresh();
      assert.deepEqual(f.creator.missing(f.creator.party[0]),[]);
      f.creator.start();
      assert.equal(game.snapshot().party.length,1);
      f.document.querySelector('#go').onclick();
      for(let i=0;i<24&&game.status().mode==='battle';i++){
        const s=game.snapshot();
        const p=s.party.find(p=>p.id===s.order[s.active]);
        if(!p)break;
        const enemies=s.enemies.filter(e=>e.hp>0);
        const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
        const nearest=c=>Math.min(...enemies.map(e=>dist(c,e)));
        let action=false;
        const summon='familiar_'+school;
        const hasPet=s.fam.some(q=>q.owner===p.id&&q.hp>0);
        const actions=i===0?[summon]:[standard,'famHit','move',...(hasPet?[]:[summon]),'hit','rest'];
        for(const key of actions){
          if(key==='rest'&&p.fv>=4)continue;
          if(!game.selectAction(key)){
            trace.push([key,false]);
            continue;
          }
          const targets=[];
          for(let y=0;y<10;y++)for(let x=0;x<10;x++){
            if(game.canTarget(x,y))targets.push({x,y});
          }
          trace.push([key,targets,game.snapshot()]);
          if(!targets.length)continue;
          if(key==='move'){
            targets.sort((a,b)=>nearest(a)-nearest(b));
            if(nearest(targets[0])>=nearest(p))continue;
          }else if(key.startsWith('familiar_')){
            targets.sort((a,b)=>nearest(a)-nearest(b));
          }
          const {x,y}=targets[0],before=game.snapshot();
          game.act(x,y);
          const after=game.snapshot();
          trace.push([key,x,y,after]);
          if(JSON.stringify(before)!==JSON.stringify(after)){
            acted.push(key);
            action=true;
            break;
          }
        }
        if(!action){
          game.endTurn();
          trace.push(['end',game.snapshot()]);
        }
      }
      assert.ok(acted.includes('familiar_'+school),JSON.stringify(acted));
      const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
      const result={entries:trace.length,randomCalls:rolls.length,
        stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
      assert.ok(acted.includes('famHit'));
      assert.ok(acted.includes(standard),JSON.stringify(acted));
      assert.deepEqual(result,baryonReference[school]);
    }finally{Math.random=originalRandom}
  });
}

// Referencia de Éter: fichas iniciales válidas con los niveles de aprendizaje nuevos.
const etherReference={
  "evshield": {
    "entries": 57,
    "randomCalls": 32,
    "stateHash": "469781dd3f66ff9279d7a47f2d472608b47bc64d2466d0772a189ed804fdf779",
    "randomHash": "9c9bb62a9d100dfdf8875bf7e9361538d73dadf309f6293a8d8e043e50d6369e",
    "saveHash": "9050ae7bc1957afab8522270a055719fa48737aac4fcf8ee5ffb8707e03b20e4"
  },
  "evcrystal": {
    "entries": 37,
    "randomCalls": 30,
    "stateHash": "edd3572219f606abb34adbf9c00a376329ff1261673d68d57a237ffa162c13cd",
    "randomHash": "cf0f0d3055098a35a2f6d83c30898725a52546f5bc4f14ce57997d0bbcfdc243",
    "saveHash": "611effd9649f7aa6ca75f0a9d7ad71941cb9d5b7eacd1ca0331ba950e96c7fb5"
  },
  "evshock": {
    "entries": 15,
    "randomCalls": 18,
    "stateHash": "9baa8acf853ecc09bbeb192768701d68fabfd53a0b84aa37f88ab0c04d3b05e4",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "7394045616f2875f920ee846abab94b25d52483f868ee560519519c5ca21968c"
  }
};
for(const [skill,talent] of [['evshield','evRepair'],['evcrystal','evApparition'],['evshock','evPersist']]){
  test('equivalencia 5.5: Éter '+skill,()=>{
    const f=fixture(),originalRandom=Math.random;
    let seed=682441;
    const rolls=[],trace=[],acted=[];
    Math.random=()=>{
      seed=seed*16807%2147483647;
      const value=seed/2147483647;
      rolls.push(value);
      return value;
    };
    try{
      const game=startApp(f.services,f.platform);
      f.library.create();
      Object.assign(f.creator.party[0],{
        name:'Ena',cls:'evocador',weapon:0,
        attrs:[0,0,1,0,4,0,0,0,0,0],
        learned:{[skill]:1},talents:[talent]
      });
      if(skill!=='evshock'){
        f.creator.add();
        Object.assign(f.creator.party[1],{
        name:'Nox',cls:'evocador',weapon:0,
        attrs:[0,0,1,0,4,0,0,0,0,0],
        learned:{evcrystal:1},talents:['evCrystalRes']
        });
      }
      f.creator.refresh();
      for(const p of f.creator.party)assert.deepEqual(f.creator.missing(p),[]);
      f.creator.start();
      assert.equal(game.snapshot().party.length,skill==='evshock'?1:2);
      f.document.querySelector('#go').onclick();
      for(let i=0;i<36&&game.status().mode==='battle';i++){
        const s=game.snapshot(),p=s.party.find(p=>p.id===s.order[s.active]);
        if(!p)break;
        const enemies=s.enemies.filter(e=>e.hp>0);
        const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
        const nearest=c=>Math.min(...enemies.map(e=>dist(c,e)));
        let action=false;
        for(const key of [p.id===s.party[0].id?skill:'evcrystal','move','hit','rest']){
          if(key==='rest'&&p.fv>=4)continue;
          if(!game.selectAction(key)){
            trace.push([key,false]);
            continue;
          }
          let targets=[];
          for(let y=0;y<10;y++)for(let x=0;x<10;x++)if(game.canTarget(x,y))targets.push({x,y});
          trace.push([key,targets,game.snapshot()]);
          if(!targets.length)continue;
          if(key==='evshield'){
            targets=targets.filter(c=>s.party.some(a=>a.x===c.x&&a.y===c.y&&!a.evShield?.dur));
            if(!targets.length)continue;
          }
          if(key==='move'){
            targets.sort((a,b)=>nearest(a)-nearest(b));
            if(nearest(targets[0])>=nearest(p))continue;
          }
          const {x,y}=targets[0],before=game.snapshot();
          game.act(x,y);
          const after=game.snapshot();
          trace.push([key,x,y,after]);
          if(JSON.stringify(before)!==JSON.stringify(after)){
            action=true;
            acted.push(key);
            break;
          }
        }
        if(!action){
          game.endTurn();
          trace.push(['end',game.snapshot()]);
        }
      }
      assert.ok(acted.includes(skill),JSON.stringify(acted));
      if(skill!=='evshock')assert.ok(acted.includes('evcrystal'));
      const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
      const result={entries:trace.length,randomCalls:rolls.length,
        stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
      assert.deepEqual(result,etherReference[skill]);
    }finally{Math.random=originalRandom}
  });
}

// Referencia actualizada solo para el reemplazo de cargas por gasto de FV
// con generación taquiónica por habilidad ofensiva clasificada.
const arcaneReference={
  "acDis": {
    "entries": 16,
    "randomCalls": 18,
    "stateHash": "8000d5fc07efd1ccce3ef852937e33bfa59879817619d2bfb6f12f8ef35de1e1",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "8f993978e826780d2e51833ea92c5662d13e9dc88c1fdff2e3938a652451b593"
  },
  "acVoid": {
    "entries": 22,
    "randomCalls": 18,
    "stateHash": "69bc6705ed59a8a2953722f5a680d52728deec495c39334ff6113de5a4d0b3b9",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "2fd98459affced2ca727848a9ccf81aaaeaec865f54085f4c45a57d241f5eba0"
  },
  "acTeleport": {
    "entries": 39,
    "randomCalls": 18,
    "stateHash": "366fa1297b29bfcd315a0743f25972ba16026c83444d430f73d6832792a57746",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "9e5a9c5bbf95c4a916b38e46a9c734078d208bf55e828201e5708d02c53de715"
  },
  "acClone": {
    "entries": 35,
    "randomCalls": 18,
    "stateHash": "05e212d97f2d150fe0ba761696f141e1a21c766782b63c4358e1f61d576f9978",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "7640ce6b75140034a621ad56e760088256ff470252c85f01117c9f555e11782c"
  }
};
for(const [skill,talent] of [['acDis','acChance'],['acVoid','acDestiny'],['acTeleport','acJump'],['acClone','acMirage']]){
  test('equivalencia 5.6: Arcano '+skill,()=>{
    const f=fixture(),originalRandom=Math.random;
    // Estas dos fichas históricas se crearon antes de exigir una ofensiva inicial y
    // niveles. Mantener ese contexto para verificar que sus combates no cambian.
    // Los requisitos actuales se prueban en progression-session.test.mjs.
    if (skill==='acTeleport'||skill==='acClone') f.platform.progressionMetadata={};
    let seed=682441;
    const rolls=[],trace=[],acted=[];
    Math.random=()=>{
      seed=seed*16807%2147483647;
      const value=seed/2147483647;
      rolls.push(value);
      return value;
    };
    try{
      const game=startApp(f.services,f.platform);
      f.library.create();
      Object.assign(f.creator.party[0],{
        name:'Ena',cls:'arcanista',weapon:0,
        attrs:skill==='acClone'?[0,0,1,0,2,2,0,0,0,0]:[0,0,0,0,2,0,0,0,3,0],
        learned:skill==='acClone'?{acClone:1,acAbyssDevour:1}:{[skill]:1},talents:[talent]
      });
      f.creator.refresh();
      for(const p of f.creator.party)assert.deepEqual(f.creator.missing(p),[]);
      f.creator.start();
      assert.equal(game.snapshot().party.length,1);
      f.document.querySelector('#go').onclick();
      for(let i=0;i<36&&game.status().mode==='battle';i++){
        const s=game.snapshot(),p=s.party.find(p=>p.id===s.order[s.active]);
        if(!p)break;
        const enemies=s.enemies.filter(e=>e.hp>0);
        const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
        const nearest=c=>Math.min(...enemies.map(e=>dist(c,e)));
        let action=false;
        for(const key of ['acStar',skill,...(skill==='acClone'?['acAbyssDevour']:[]),'move','hit','rest']){
          if(key==='rest'&&p.fv>=4)continue;
          if(!game.selectAction(key)){
            trace.push([key,false]);
            continue;
          }
          let targets=[];
          for(let y=0;y<10;y++)for(let x=0;x<10;x++)if(game.canTarget(x,y))targets.push({x,y});
          trace.push([key,targets,game.snapshot()]);
          if(!targets.length)continue;
          if(key==='move'||key==='acTeleport'){
            targets.sort((a,b)=>nearest(a)-nearest(b));
            if(nearest(targets[0])>=nearest(p))continue;
          }
          const {x,y}=targets[0],before=game.snapshot();
          game.act(x,y);
          const after=game.snapshot();
          trace.push([key,x,y,after]);
          if(JSON.stringify(before)!==JSON.stringify(after)){
            action=true;
            acted.push(key);
            break;
          }
        }
        if(!action){
          game.endTurn();
          trace.push(['end',game.snapshot()]);
        }
      }
      assert.ok(acted.includes(skill),JSON.stringify(acted));
      if(skill==='acClone')assert.ok(acted.includes('acAbyssDevour'),'Reflejo debe financiarse con taquiones generados en combate');

      const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
      const result={entries:trace.length,randomCalls:rolls.length,
        stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
      assert.deepEqual(result,arcaneReference[skill]);
    }finally{Math.random=originalRandom}
  });
}

// Adaptación no hereda las cargas ni genera taquiones del Arcanista.
const echoReference={
  "ecoSelf": {
    "entries": 51,
    "randomCalls": 18,
    "stateHash": "8e690354f502c659384625071e6b7dc7711dfeeb5123856f368afaccfdb6dba0",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "cd14fbae4dfec23c27ef4d320e12ec1e46340f7e9edd84ad3860c89d3273e807"
  },
  "ecoAdapt": {
    "entries": 50,
    "randomCalls": 29,
    "stateHash": "8e7d8d3f1d49a112c22b230595e6940c88e0a48e16e1260ad8a7780828af754d",
    "randomHash": "bb978a5d003099d9951ca2fc9de7d96187c0f9d147622e2e97f88469bdcf0f24",
    "saveHash": "746d71f79b5826a99512410478ce25042d7cf55624787adf08d07b808faaaea2"
  },
  "ecoUsurp": {
    "entries": 46,
    "randomCalls": 18,
    "stateHash": "8b5173a737d4e3105d0bc3614ffbb6cd8b2cd2ce7537a58832e4459aa38262d1",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "07ee193385c2ba3b1275724de0d0ad9d69c34f626d12d6eb90f2eae902c4004a"
  }
};
for(const [skill,talent] of [['link','ecoSelf'],['link','ecoAdapt'],['imitate','ecoUsurp']]){
  test('equivalencia 5.7: Eco '+talent,()=>{
    const f=legacyEchoFixture(fixture()),originalRandom=Math.random;
    let seed=682441;
    const rolls=[],trace=[],acted=[];
    Math.random=()=>{
      seed=seed*16807%2147483647;
      const value=seed/2147483647;
      rolls.push(value);
      return value;
    };
    try{
      const game=startApp(f.services,f.platform);
      f.library.create();
      Object.assign(f.creator.party[0],{
        name:'Ena',cls:'mistico',weapon:0,
        attrs:talent==='ecoAdapt'?[0,0,2,0,0,3,0,0,0,0]:[0,0,0,0,4,0,0,0,1,0],
        learned:{[skill]:1},talents:[talent]
      });
      if(talent==='ecoAdapt'){
        f.creator.add();
        Object.assign(f.creator.party[1],{name:'Ada',cls:'arcanista',weapon:0,
          attrs:[0,0,0,0,2,0,0,0,3,0],learned:{acDis:1},talents:['acPost']});
      }
      f.creator.refresh();
      for(const p of f.creator.party)assert.deepEqual(f.creator.missing(p),[]);
      f.creator.start();
      assert.equal(game.snapshot().party.length,talent==='ecoAdapt'?2:1);
      f.document.querySelector('#go').onclick();
      for(let i=0;i<36&&game.status().mode==='battle';i++){
        const s=game.snapshot(),p=s.party.find(p=>p.id===s.order[s.active]);
        if(!p)break;
        const enemies=s.enemies.filter(e=>e.hp>0);
        const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
        const nearest=c=>Math.min(...enemies.map(e=>dist(c,e)));
        let action=false;
        for(const key of (p.cls==='mistico'?[...(p.ecoSelfActive||p.copyAlly||p.copyEnemy?[]:[skill]),'acStar','echoBlow','acDis','move','hit','rest']:['acStar','acDis','move','hit','rest'])){
          if(key==='rest'&&p.fv>=4)continue;
          if(!game.selectAction(key)){
            trace.push([key,false]);
            continue;
          }
          let targets=[];
          for(let y=0;y<10;y++)for(let x=0;x<10;x++)if(game.canTarget(x,y))targets.push({x,y});
          trace.push([key,targets,game.snapshot()]);
          if(key==='link')targets=targets.filter(c=>talent==='ecoSelf'?c.x===p.x&&c.y===p.y:!(c.x===p.x&&c.y===p.y));
          if(!targets.length)continue;
          if(key==='move'||key==='acTeleport'){
            targets.sort((a,b)=>nearest(a)-nearest(b));
            if(nearest(targets[0])>=nearest(p))continue;
          }
          const {x,y}=targets[0],before=game.snapshot();
          game.act(x,y);
          const after=game.snapshot();
          trace.push([key,x,y,after]);
          if(JSON.stringify(before)!==JSON.stringify(after)){
            action=true;
            acted.push([p.cls,key]);
            break;
          }
        }
        if(!action){
          game.endTurn();
          trace.push(['end',game.snapshot()]);
        }
      }
      assert.ok(acted.some(([cls,key])=>cls==='mistico'&&key===skill),JSON.stringify(acted));

      const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
      const result={entries:trace.length,randomCalls:rolls.length,
        stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
      assert.deepEqual(result,echoReference[talent]);
      if(talent==='ecoAdapt')assert.ok(acted.some(([cls,key])=>cls==='mistico'&&key==='acDis'));
      if(talent==='ecoUsurp')assert.ok(acted.some(([cls,key])=>cls==='mistico'&&key==='echoBlow'));
    }finally{Math.random=originalRandom}
  });
}

// Referencia medida sobre la fase 5.7 antes de consolidar el ciclo.
test('equivalencia 6.1: turnos consecutivos de un grupo mixto',()=>{
  const f=legacyEchoFixture(fixture()),originalRandom=Math.random;
  let seed=846137;
  const rolls=[],trace=[],actors=[];
  Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
  };
  f.services.combat.actor=(state,unit,label)=>actors.push([state.round,unit?.id,label]);
  try{
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{name:'Ada',cls:'barbaro',weapon:0,
      attrs:[0,0,1,0,4,0,0,0,0,0],learned:{charge:1},talents:['baIra']});
    f.creator.add();
    Object.assign(f.creator.party[1],{name:'Ena',cls:'mistico',weapon:0,
      attrs:[0,0,2,0,0,3,0,0,0,0],learned:{link:1},talents:['ecoAdapt']});
    f.creator.add();
    Object.assign(f.creator.party[2],{name:'Luz',cls:'arcanista',weapon:0,
      attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acDis:1},talents:['acPost']});
    f.creator.refresh();
    for(const p of f.creator.party)assert.deepEqual(f.creator.missing(p),[]);
    f.creator.start();
    f.document.querySelector('#go').onclick();
    const heroes=new Set();
    for(let i=0;i<15&&game.status().mode==='battle';i++){
      const s=game.snapshot(),p=s.party.find(p=>p.id===s.order[s.active]);
      if(!p)break;
      heroes.add(p.cls);
      if(p.cls==='mistico'&&game.selectAction('link')){
        const ally=s.party.find(a=>a.cls==='arcanista'&&a.hp>0);
        if(ally&&game.canTarget(ally.x,ally.y))game.act(ally.x,ally.y);
      }
      trace.push(['before',game.status(),game.snapshot()]);
      game.endTurn();
      trace.push(['after',game.status(),game.snapshot()]);
    }
    assert.equal(heroes.size,3);
    assert.ok(game.snapshot().round>=2);
    assert.ok(actors.some(([,id])=>id?.startsWith('e')));
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result={entries:trace.length,randomCalls:rolls.length,
      stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls),actorHash:digest(actors)};
    assert.deepEqual(result,{
      entries:12,randomCalls:40,
      stateHash:'26d1d176b0a7c00b57959e3d732a7bd0ec276a904d7038560cbd25c265052cec',
      randomHash:'1fbf329d994e08aa0e500e75888fdf787a523c2cd2c58063ce67f419e197b63a',
      saveHash:'7f4d0d0802e2113fb15495053c39e950a7ce5db5ea0f93a05810bf52af9c0ced',
      actorHash:'0b691e8cd0e48009c67f6960cf266ab671e240d2895b3fefc58621be31a9d050'
    });
  }finally{Math.random=originalRandom}
});

// Referencia de la preparación de los cinco mapas tomada antes de la fase 6.2.
test('equivalencia 6.2: preparación e iniciativa de los cinco encuentros',()=>{
  const f=fixture(),originalRandom=Math.random;
  let seed=942117;
  const rolls=[],trace=[],actors=[];
  Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
  };
  f.services.combat.actor=(state,unit,label)=>actors.push([state.stage,state.round,unit?.id,label]);
  try{
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{name:'Ada',cls:'barbaro',weapon:0,
      attrs:[0,0,1,0,4,0,0,0,0,0],learned:{charge:1},talents:['baIra']});
    f.creator.add();
    Object.assign(f.creator.party[1],{name:'Luz',cls:'arcanista',weapon:0,
      attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acDis:1},talents:['acPost']});
    f.creator.refresh();
    for(const p of f.creator.party)assert.deepEqual(f.creator.missing(p),[]);
    f.creator.start();
    let previous=game.snapshot();
    for(let stage=0;stage<5;stage++){
      const candidate=structuredClone(previous);
      candidate.stage=stage;candidate.phase='camp';
      for(const p of candidate.party){
        p.hp=1;p.fv=0;p.root=2;p.chaosLoads=3;p.relicBattle={firstAttack:true};
        p.burrow={x:1,y:2,radius:5};p.acUsed={acGather:true};
        p.inventory={stone:0};
      }
      f.services.repo.read=()=>structuredClone(candidate);
      f.library.open({id:'test-campaign',title:'Expedición de prueba'});
      assert.equal(game.snapshot().stage,stage);
      trace.push(['before',game.snapshot()]);
      f.document.querySelector('#go').onclick();
      const after=game.snapshot();
      assert.equal(after.stage,stage);
      assert.ok(after.timeline51.length>=after.party.length);
      assert.ok(after.enemies.length>0);
      assert.ok(after.party.every(p=>!p.burrow));
      trace.push(['after',after,game.status()]);
      previous=after;
    }
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    const result={entries:trace.length,randomCalls:rolls.length,
      stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls),actorHash:digest(actors)};
    assert.deepEqual(result,{
      entries:10,randomCalls:162,
      stateHash:'3b5dfe8f5ceecae995c03ae662b09165e47555d3888111789ed672e84cb6445b',
      randomHash:'0fb7fa0b2bca376fdd29dce8e69f731fa60beffd385956e073cd32d162eeb507',
      saveHash:'baa12e9dd174ef09a4d0aa1fff4ed6277fc8d68994267db182448774ab1fac61',
      actorHash:'4c31bddca97b0d95a32c97bcfb6fefdc2b84d31a4264f360e293113443903a3d'
    });
  }finally{Math.random=originalRandom}
});

// Referencia de resolución de resultados capturada antes de la fase 6.3.
test('equivalencia 6.3: victoria, derrota, práctica y cierre de campaña',()=>{
  const f=fixture(),originalRandom=Math.random;
  let seed=812431;
  const rolls=[],trace=[];
  Math.random=()=>{
    seed=seed*16807%2147483647;
    const value=seed/2147483647;
    rolls.push(value);
    return value;
  };
  try{
    const game=startApp(f.services,f.platform);
    f.library.create();
    Object.assign(f.creator.party[0],{name:'Ada',cls:'barbaro',weapon:0,
      attrs:[0,5,0,0,0,0,0,0,0,0],learned:{charge:1},talents:['baIra']});
    f.creator.refresh();
    assert.deepEqual(f.creator.missing(f.creator.party[0]),[]);
    f.creator.start();
    f.document.querySelector('#go').onclick();
    const initial=game.snapshot();
    assert.equal(initial.phase,'battle');
    for(const [id,stage,expected,practice] of [
      [2,0,'victory',false],[3,1,'lost',false],[4,2,'victory',true],[5,4,'won',false]
    ]){
      const candidate=structuredClone(initial);
      candidate.stage=stage;candidate.encounterId=id;candidate.nextEncounterId=id+1;
      candidate.practice=practice;
      for(const e of candidate.enemies)e.hp=0;
      if(expected==='lost')for(const p of candidate.party)p.hp=0;
      f.services.repo.read=()=>structuredClone(candidate);
      f.library.open({id:'test-campaign',title:'Expedición de prueba'});
      assert.equal(game.snapshot().phase,'battle');
      trace.push(['before',game.snapshot()]);
      game.endTurn();
      const after=game.snapshot();
      assert.equal(after.phase,expected);
      assert.ok(after.resolvedEncounters.includes(id));
      trace.push(['after',after,game.status()]);
      game.endTurn();
      assert.deepEqual(game.snapshot(),after);
    }
    const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
    assert.deepEqual({entries:trace.length,randomCalls:rolls.length,
      stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)},{
      entries:8,randomCalls:20,
      stateHash:'147fa8ac32707b9fd1edeabf94cd5642b16ce59a1d92fe5b23953c7ef8976cee',
      randomHash:'93677498d94be4c06457a107c44405b626873efd9dea58312854dfd3d37202cc',
      saveHash:'fa90efe92ac20184de6b48e3cd22fd5f0babfb5d38b6364090e399698d1b0f9b'
    });
  }finally{Math.random=originalRandom}
});
