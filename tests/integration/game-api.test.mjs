import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const EXPECTED_ACTION_EQUIVALENCE = {
  entries:37,randomCalls:26,
  stateHash:'ca4e81c91b24167a383ef5bd3074c67fb24544d457c5b0a0339a11889588784f',
  randomHash:'6413eeff220b172971c357e90850772f3b58edd94b6dbfc23e2a32b819c86675',
  saveHash:'419abd5818a1f8a6ae06e72b2341d2f77016bdefcb1f428f80c40078929a8259'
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
      entries:69,randomCalls:28,
      stateHash:'abc7b25a34a5c328febd0e37b6c4e41131efb6258443c04ee56d938aa2430dc7',
      randomHash:'10ec3483b858ed1d456fc3775b04993e99566876afe343a7f7afe103223d64fb',
      saveHash:'4420476c5480eac2da122d76d4e457655e9ec4f1ae50aac0b6b8fc6b6bf91246'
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
    "entries": 26,
    "randomCalls": 24,
    "stateHash": "8b9f62479c979767f4f44f4751b3f46b7b27f0e5c2d26a67c6a114967b8bc196",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "31b1987eea20391c492dbb928b77b5b016662dda877d1730191f6aab451ed3b7"
  },
  "air": {
    "entries": 46,
    "randomCalls": 27,
    "stateHash": "8a91f6dc05645aa8e54671a21aae4645a6bfd583db1143f683ef89f120fd7e22",
    "randomHash": "f72e957c63be77d108700894e85c75a1877fec075589ac4e9c980d9e892fc085",
    "saveHash": "9e4413842ba2158445002dc42b832a8814cc5f2ada233e5d083e8f1a1259c091"
  },
  "water": {
    "entries": 59,
    "randomCalls": 22,
    "stateHash": "7ea01f75943f2587387b232ec6e46336fe2ae5edf12328b0ffa064ab9bca2cfb",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "e3267a77919fb9a058810099ccc9f9acb3a29d6a2418b7a4b2415dc1767e5218"
  },
  "earth": {
    "entries": 53,
    "randomCalls": 22,
    "stateHash": "d6cdece97bb79c1c625315a48916f3c407c7a05c413360c2957ac60331b35208",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "2aea2e8f73978b7cd6c6955ac5995137e80a8d4c90b6944f6fab1678dfabc7a5"
  },
  "wild": {
    "entries": 53,
    "randomCalls": 22,
    "stateHash": "2a104c7ea62f35d59f0a9e93ed27e43e667e02982a2cc502bb5da8f724d939ad",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "b1a084d7c55b940ae00f62390d1e535c077ab32f11f11a353099d425fbb488a8"
  },
  "normality": {
    "entries": 53,
    "randomCalls": 24,
    "stateHash": "554b1cb8627569996f9789ed020d36fb2131395409a40537a4a35178a759a012",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "6a408144770c0e7a8c8433510a28f2bd721414b3f1a128449b46dc5146784e55"
  },
  "distortion": {
    "entries": 53,
    "randomCalls": 24,
    "stateHash": "060da6413e56b39f7388a8809857b7a848abcdddc0623df5705b857fad48dd1c",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "1ab5b3c481d336c5cc41542bbb411e1501a99a39a0448e1270a696d197f9b73e"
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
    "randomCalls": 30,
    "stateHash": "78d2fc77e9bca660cd16ef812ede43664c6387299879245c55bd8ad30629a5b0",
    "randomHash": "cf0f0d3055098a35a2f6d83c30898725a52546f5bc4f14ce57997d0bbcfdc243",
    "saveHash": "b7f78075636c54cabbf37f0dd1d63f4f803ffae213ba2f6f5c8b58aab2b5e7e3"
  },
  "evcrystal": {
    "entries": 37,
    "randomCalls": 30,
    "stateHash": "55aa677bd1a177cc3290e05dbcbac4856e5561be05cc5e1063476a91756eef56",
    "randomHash": "cf0f0d3055098a35a2f6d83c30898725a52546f5bc4f14ce57997d0bbcfdc243",
    "saveHash": "6e50e7290db363c39249c54ae0fede9b2f75444f2168ef43d0d1d0602586b343"
  },
  "evshock": {
    "entries": 15,
    "randomCalls": 18,
    "stateHash": "4aa000d6afcc9adabde7a7476d61a0cab7a538d0abbefbc80c93c29bc0801e54",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "138bf6ff6a9f182098c791b1a0b31d4dc6dbfd4c44dda725a1dcbb13cae3b10c"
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
    "stateHash": "dd6fb4af3a74be4be020dc801dc4de17a2bbc3433d62bfb6e6869bcc71a497d0",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "378dc56f2f8a283528909eefc0e3bdab47682ce623598afe81a3adee0b0d09cb"
  },
  "acVoid": {
    "entries": 22,
    "randomCalls": 18,
    "stateHash": "2df97b208a88bfcc850420eb70f0326e86433370605ee73034f632c3cff2efa7",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "724281d362c33bdfb884d5da8f1320f529d4705995bc91e413a389c08ed30235"
  },
  "acTeleport": {
    "entries": 34,
    "randomCalls": 16,
    "stateHash": "de5f206be909768e14575acacdc8bc406b86b2e4f0d3535c7c82e405b1954401",
    "randomHash": "756bb1a584ee69ad53cbc9326a3b62237d3cca77cd2fbec64bec3eabf004ad82",
    "saveHash": "3b105946cbfffb9fcb931ee1226e193609327ddd9d22a0ac4cb7c626aa55a542"
  },
  "acClone": {
    "entries": 35,
    "randomCalls": 18,
    "stateHash": "0f872bc56aaa089f711ce19cc20923ba1257e45863a28cf5f7456d537544f686",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "29434cb4cc42a914b047c2665e01426e9568402875e1ce121e0cc663904a32cf"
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
    "entries": 44,
    "randomCalls": 16,
    "stateHash": "ea166c1dfd18732d21e098b782336b665079e2110bc6d2a9a63ae54be26837a0",
    "randomHash": "756bb1a584ee69ad53cbc9326a3b62237d3cca77cd2fbec64bec3eabf004ad82",
    "saveHash": "fe5467ffff0720f4bc9779a18cee76753180d647880417f4be337bd50b22877e"
  },
  "ecoAdapt": {
    "entries": 50,
    "randomCalls": 29,
    "stateHash": "e456fc8b7683ac942cff23a0761e68ef744bd2d6efd059f912cffbbed2550d07",
    "randomHash": "bb978a5d003099d9951ca2fc9de7d96187c0f9d147622e2e97f88469bdcf0f24",
    "saveHash": "f01bbac96d07525c60ba08c1139295bbfbd67996368ca734fa7f5a3fee3b270a"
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
      stateHash:'9f0eab8c0003bf199afab620ec2012a2fd58156c12029fca02e1c254ce095ed6',
      randomHash:'1fbf329d994e08aa0e500e75888fdf787a523c2cd2c58063ce67f419e197b63a',
      saveHash:'2cf68261e363cdef66a5a1e2214cd06e99fec2c3b76f139084ffff6585c7b7ea',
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
      stateHash:'7971c91cafd941330617301eab39963b1569cfc678675fd63639d5ed94a666bf',
      randomHash:'0fb7fa0b2bca376fdd29dce8e69f731fa60beffd385956e073cd32d162eeb507',
      saveHash:'07897f214687cfddf7c8e1f5aed969d74cdae57be84ebc8f3b311142ed3c95c9',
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
