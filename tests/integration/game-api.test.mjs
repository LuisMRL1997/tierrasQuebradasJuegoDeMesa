import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const EXPECTED_ACTION_EQUIVALENCE = {
  entries:37,randomCalls:26,
  stateHash:'cae5275fc23e2269453f4bf117c11f6c5792dd965657dd5fa6076333e77607ba',
  randomHash:'6413eeff220b172971c357e90850772f3b58edd94b6dbfc23e2a32b819c86675',
  saveHash:'986e03f56c1a5ac1b6004e57965aebd3ca73cd18bd1211a83a14ad46590b72fa'
};
import {createGame, startApp} from '../../js/game.mjs';

import {fixture} from '../helpers/game-fixture.mjs';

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
      entries:97,randomCalls:32,
      stateHash:'8b638aaeebe8351d2fe030100e6e722d87c6fff0d26b84d2e844342c08babe35',
      randomHash:'e4383f00feae2d8729f34775aecbe32f2a0620719fb93c84f7479c0024410ca3',
      saveHash:'ae0fa5c9ae9e697c8b25089dbdb5e02e68f782eb70d9e1720b09f65bc4614279'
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
      entries:89,randomCalls:29,
      stateHash:'49afd00c126c0e0c798e54be518bbbd27023ef2f6231e818d5d96cf101d0698b',
      randomHash:'fe8a779ea1f9503d98194cb2b3021c72b5e51ca6b76cb75838ff282cad272c13',
      saveHash:'160ec00e76f1ad317dd57bbc8ae8cecbfef76c57559171d6f52015fa696b5ec3'
    });
  } finally {Math.random=originalRandom}
});

// Referencia capturada antes de extraer las escuelas de Barión (fase 5.3).
const baryonReference={
  "fire": {
    "entries": 17,
    "randomCalls": 22,
    "stateHash": "6a17ab6122689881c39f7ec5f7b894fc95434e77d6b12c9a678e4b82d7344ddd",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "9846b3116b8dad778751e2f6d8ea6b44b9483784a45716e73d871d664ea4f504"
  },
  "air": {
    "entries": 28,
    "randomCalls": 26,
    "stateHash": "816fe1e4bc85195cb1a40e9f1c2ac8579c0496583c360bf48e9237e66b17ca56",
    "randomHash": "2f4ce3cbd1410c2ee55537414a56e1b9be1ac436daf9f1f3f9e2117b66ee44b5",
    "saveHash": "7cc6f6d67a6dab04022b58444c86d518cf3dd117943b84232854dce092323941"
  },
  "water": {
    "entries": 50,
    "randomCalls": 21,
    "stateHash": "73132831ce8ec01c13cce2371a5b718dbba27304a4f30915fd943fb6a0682d8b",
    "randomHash": "fac14ae46e3b5dd503588983811fdd5feb6291f75c7f58b5dad64eded81c0d41",
    "saveHash": "a4644815c85858e9d2245a2a02f5a9f6aea72864f64f623bd50bde6c0a81e4c1"
  },
  "earth": {
    "entries": 53,
    "randomCalls": 22,
    "stateHash": "fc45d12b4ed3e8b83e09183f8fe7b3117b8b93f2c6fd8cfe5c0f15ac89ebe9af",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "bd94cec3c30c7e956dd9e178fac84f3ebf8dd298aa9953ce546658086da619f0"
  },
  "wild": {
    "entries": 44,
    "randomCalls": 21,
    "stateHash": "64c3229349c31a02d1b246a2f0841d6dda8caac385c9549aea59033bb9790566",
    "randomHash": "fac14ae46e3b5dd503588983811fdd5feb6291f75c7f58b5dad64eded81c0d41",
    "saveHash": "3b1ddbe7193d09e8b54a090605d2fb0186a4c84750a61865c78bafa57911ec4b"
  },
  "normality": {
    "entries": 51,
    "randomCalls": 22,
    "stateHash": "290da9baeb2843d88f9126b2fa0cf78e45a1b882d0b9dd47574f522b38b1cca7",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "e2a7a541e61704f9851949438bf821b1c93b323c188a55114750c5dc5fd139fd"
  },
  "distortion": {
    "entries": 42,
    "randomCalls": 21,
    "stateHash": "c4166641318b359c7070038326ace37768094658e78809b5c736cc59bbb593d4",
    "randomHash": "fac14ae46e3b5dd503588983811fdd5feb6291f75c7f58b5dad64eded81c0d41",
    "saveHash": "eab541623da3ae0e4a8ebac81d09cf251b92edebaaba7da496c67999054f6549"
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

// Referencia de Éter tras el rediseño de Resonancia innata, contrastada con 5.5.
const etherReference={
  "evshield": {
    "entries": 57,
    "randomCalls": 31,
    "stateHash": "32a0bb9e2bdccc0c85a0d766a6970a7bfcbeb274e49573348d14e46a8d1327bc",
    "randomHash": "9a9b6414cfd2036f65ad4711997cefc9c97c9a07bbede70674fa1814a49fbcb7",
    "saveHash": "c39850b38e4affcf36d9c58c9ee8624496ee70362ddb64701b5583d25770d89f"
  },
  "evcrystal": {
    "entries": 37,
    "randomCalls": 30,
    "stateHash": "d23d54f3bc75d59610eefd47131a68aedd8a08f819fd2f3096ef15726081a051",
    "randomHash": "cf0f0d3055098a35a2f6d83c30898725a52546f5bc4f14ce57997d0bbcfdc243",
    "saveHash": "63eb6e20a1246cd452af2fd203cbf8a11eb4d859a5c4130e789f810e19e3a3d7"
  },
  "evshock": {
    "entries": 15,
    "randomCalls": 18,
    "stateHash": "1b7e763e09c4367cc040656e400ff6239f9b310b1513459dfd0385851d76ca15",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "f81392a1d51937e6358130e7b2447a5538a9b4bbe6189afa6de2e471ad98aa2c"
  }
};
for(const [skill,talent] of [['evshield','evRepair'],['evcrystal','evApparition'],['evshock','evOssuary']]){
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
        learned:{evcrystal:1},talents:['evTwin']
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
    "entries": 18,
    "randomCalls": 18,
    "stateHash": "a24741bed2e22abbb2e68b461d36d7baa30de2eb448a96cb27a2195564c65d9a",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "3312898c19e62f561c8b1714494213c73cf61e6f627536ac60ca60a53e223a74"
  },
  "acVoid": {
    "entries": 24,
    "randomCalls": 18,
    "stateHash": "ce9e835917ac82f23284863301305b6861efb49daed8c73509f47b82cd2952a3",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "0f23c29e9139486d36a7e35b26990b760ef721135bca1735a72e6f2d8f526cf8"
  },
  "acTeleport": {
    "entries": 30,
    "randomCalls": 18,
    "stateHash": "ebb1d1fee10062ed3d4472321004786b555ed882fd72b0e426977cbe5d8944e2",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "62725aee993ccaca01acb0143677c96d2a5830dce1a764104c299782988fd682"
  },
  "acClone": {
    "entries": 35,
    "randomCalls": 18,
    "stateHash": "5af3e78bdcb53b80fe89c9d5231f12fa8993668baa311c82e21d7a060dcd9387",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "7a2f95c0237ad0c637229fc1142acd2fe5d471cc3bf1db99ee4c9f363bb98ec1"
  }
};
for(const [skill,talent] of [['acDis','acChance'],['acVoid','acDestiny'],['acTeleport','acJump'],['acClone','acMirage']]){
  test('equivalencia 5.6: Arcano '+skill,()=>{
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
    "entries": 44,
    "randomCalls": 16,
    "stateHash": "ea166c1dfd18732d21e098b782336b665079e2110bc6d2a9a63ae54be26837a0",
    "randomHash": "756bb1a584ee69ad53cbc9326a3b62237d3cca77cd2fbec64bec3eabf004ad82",
    "saveHash": "fe5467ffff0720f4bc9779a18cee76753180d647880417f4be337bd50b22877e"
  },
  "ecoAdapt": {
    "entries": 34,
    "randomCalls": 28,
    "stateHash": "dec719870b430f3a5c75a3966f5dd6b6a56bb3e47785eb949011ba495c8f88da",
    "randomHash": "8722e127b9e92120f039272bfc928ed2718085807063ae1d454af9629303eb19",
    "saveHash": "41e77153b8749c3ca6ffb046957d6d7e16e431e853b40277f96abbc803f54226"
  },
  "ecoUsurp": {
    "entries": 46,
    "randomCalls": 18,
    "stateHash": "2dc8645c526e5a0984f3bb42e4986cea0919c1b5fa344803e14ebdbb8900a5ea",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "871c6ea5458116f41757150af2c3bf9055501b5d8bf879633a09f5c05eade812"
  }
};
for(const [skill,talent] of [['link','ecoSelf'],['link','ecoAdapt'],['imitate','ecoUsurp']]){
  test('equivalencia 5.7: Eco '+talent,()=>{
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
        name:'Ena',cls:'mistico',weapon:0,
        attrs:talent==='ecoAdapt'?[0,0,2,0,0,3,0,0,0,0]:[0,0,0,0,4,0,0,0,1,0],
        learned:{[skill]:1},talents:[talent]
      });
      if(talent==='ecoAdapt'){
        f.creator.add();
        Object.assign(f.creator.party[1],{name:'Ada',cls:'arcanista',weapon:0,
          attrs:[0,0,0,0,2,0,0,0,3,0],learned:{acDis:1},talents:['acCarve']});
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
  const f=fixture(),originalRandom=Math.random;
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
      attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acDis:1},talents:['acCarve']});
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
      stateHash:'45e921eb6240c5b0083ef0ed55f4b90a5c4370f39e0508755f2ff3b5e9605957',
      randomHash:'1fbf329d994e08aa0e500e75888fdf787a523c2cd2c58063ce67f419e197b63a',
      saveHash:'434d4e03c8cfb7a7d588447a13493afee5a417565b5d13af3f942e418bc733d2',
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
      attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acDis:1},talents:['acCarve']});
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
      stateHash:'d991fe190575da0beee08b10aba396e2d4749b54685638209ba02c231260dca6',
      randomHash:'0fb7fa0b2bca376fdd29dce8e69f731fa60beffd385956e073cd32d162eeb507',
      saveHash:'ee465ebd53efc3cc71a6b4b94e46104097db2f4882489463c25180f7ead4bd28',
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
      stateHash:'9830178b6bdc627667a06e9eddc3c243f503ff599e1a112ad8787a0ee88cd37d',
      randomHash:'93677498d94be4c06457a107c44405b626873efd9dea58312854dfd3d37202cc',
      saveHash:'13d7c7bc2ddf41f8dd4ecbe4d0137b4a41fc0264d853b58f3248a2330ef7d1ae'
    });
  }finally{Math.random=originalRandom}
});
