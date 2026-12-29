import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const EXPECTED_ACTION_EQUIVALENCE = {
  entries:37,randomCalls:26,
  stateHash:'134e06caf5dc2350c66efd2cc10e437749205b2efc88e0ab44bed9af57c3d661',
  randomHash:'6413eeff220b172971c357e90850772f3b58edd94b6dbfc23e2a32b819c86675',
  saveHash:'5e20a136b192460b215e3056bddc25e77f7233ee6d0c7aad3270ab7f69eef33e'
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
      stateHash:'8bf26b9d293d9700314ea82cd5935ebf0b1b0fa6b7a5430b88f9a9f12ebf3828',
      randomHash:'e4383f00feae2d8729f34775aecbe32f2a0620719fb93c84f7479c0024410ca3',
      saveHash:'e4a115a8fc13710a52aa03c4869cf11b0730837c23f36146814f95c373a5c2c4'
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
      stateHash:'2cc25c5b112b82266cecdfd0e0f4a3af2476c71fdae740b305d69b0276aef6c4',
      randomHash:'fe8a779ea1f9503d98194cb2b3021c72b5e51ca6b76cb75838ff282cad272c13',
      saveHash:'3f635f3490912194470869daf16d6a2ba76fa184db7138cdbc27c13b39ac42f0'
    });
  } finally {Math.random=originalRandom}
});

// Referencia capturada antes de extraer las escuelas de Barión (fase 5.3).
const baryonReference={
  "fire": {
    "entries": 17,
    "randomCalls": 22,
    "stateHash": "5044a45127adcbcac74c4b888406d857d125903f575ce068aa9a0266d52cea1b",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "f2e65c6b6e9954534f0401a9571dc68e55d4f5cc4ef1522430c48a38dd79c7dc"
  },
  "air": {
    "entries": 28,
    "randomCalls": 26,
    "stateHash": "b5cdd30f3759d738e0f76dade239458b4ea60c4834138cfff0dcee585265e505",
    "randomHash": "2f4ce3cbd1410c2ee55537414a56e1b9be1ac436daf9f1f3f9e2117b66ee44b5",
    "saveHash": "79a76a09260f59741f1ad25a3b1265d6a4432ec047acaeb80ffb7729d3bf1605"
  },
  "water": {
    "entries": 50,
    "randomCalls": 21,
    "stateHash": "77115843d95d98fa09801223cbda3952da273cd54cbb00361a99ca91d39b2e82",
    "randomHash": "fac14ae46e3b5dd503588983811fdd5feb6291f75c7f58b5dad64eded81c0d41",
    "saveHash": "66847cbfc87cd6f732fccff4b88d753ead649ee7d7bfa4bbd84a582341225476"
  },
  "earth": {
    "entries": 53,
    "randomCalls": 22,
    "stateHash": "edd8e8347dc2ac1fbd8e5e7e2a86ab12526f4ae1b88d1283966b532ff6774ab1",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "37b2409ca92dffb51cc46f3563c5c6feef84f4de1273255082c9a331ac8c266b"
  },
  "wild": {
    "entries": 44,
    "randomCalls": 21,
    "stateHash": "e7fafbd61b3e417a040177faecfb05705c02ed5f19651796a00d9f638d132904",
    "randomHash": "fac14ae46e3b5dd503588983811fdd5feb6291f75c7f58b5dad64eded81c0d41",
    "saveHash": "3a0c02186aab3220e63c7dedc52fb3a0638f38ec5cbc1916b0955de853cfb1d2"
  },
  "normality": {
    "entries": 51,
    "randomCalls": 22,
    "stateHash": "a5206ebfdb48f15016156eaf62bc43278248d8b544a69014f95b001e95a55705",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "7c3523106482a2a21e1841cdba1e5301a2217636eabd6694a7b3ebdca0a16687"
  },
  "distortion": {
    "entries": 42,
    "randomCalls": 21,
    "stateHash": "4fdd37c4cc34d9ceb0b431e67846a4d029d3cab3719d5131dbf30f12875ebd14",
    "randomHash": "fac14ae46e3b5dd503588983811fdd5feb6291f75c7f58b5dad64eded81c0d41",
    "saveHash": "54b6ca17fd7b75fa988b790f5b42b4de2f75b4c3d03c7187e870ccd5a3daba47"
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
    "stateHash": "6ba92f899e3f54aa88be598912f6b360d5ea8a8e79a5559e7dbc69dd54234e25",
    "randomHash": "9a9b6414cfd2036f65ad4711997cefc9c97c9a07bbede70674fa1814a49fbcb7",
    "saveHash": "2ae62ef052c3bcbe810a7b45376f7456cf95bf68c6b294c801d29e45ade0277b"
  },
  "evcrystal": {
    "entries": 37,
    "randomCalls": 30,
    "stateHash": "6f3ff0c166703e2394ce2b8934b6c988bd8ec13fdf749053b0602cbdc09f5240",
    "randomHash": "cf0f0d3055098a35a2f6d83c30898725a52546f5bc4f14ce57997d0bbcfdc243",
    "saveHash": "ea2dab5f1c7d20a98b5d300fe786bb11091c5a03a8e7c48ef1983686facfce29"
  },
  "evshock": {
    "entries": 15,
    "randomCalls": 18,
    "stateHash": "5d4c95579b55312e1b0446aa5e706865c897f22a4829c8cadbc069e583c65a78",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "4bb97191e2e72914f43637768e8d3a44bb28026a59df8306b6ad9b734cc14c52"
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
    "stateHash": "a32354a2c2ffa9b4919c1acf3a656fca41f0c82ff735e549ad92387fdcfa3eb9",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "6a5b2dec6901a6534ce936668da8e3418dc2b70b884c8bf5f10220541dfda998"
  },
  "acVoid": {
    "entries": 24,
    "randomCalls": 18,
    "stateHash": "6f31c58346384341fb17bb1abcd9060f34dfc0f45af6c33325bab457b8079200",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "3dcd0e59ffc17470aaddc5e1fe249944b85d2753d2c095761ba6d1414d1a03a1"
  },
  "acGather": {
    "entries": 28,
    "randomCalls": 16,
    "stateHash": "da6329633275b7b4c2dfda57572e149206d3213fd018f9e844b03e389f736b2f",
    "randomHash": "756bb1a584ee69ad53cbc9326a3b62237d3cca77cd2fbec64bec3eabf004ad82",
    "saveHash": "dabe90718c8868205620ff145fc53fc6e5abf8bad5346a67e427f8926e5714ca"
  },
  "acTeleport": {
    "entries": 30,
    "randomCalls": 18,
    "stateHash": "4c7ceac5a1aaf61fd0ad9bbd1bed3b5ca5c3c9e276faa23069499f45d668bfd6",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "d26f4b82960b81b7b7b033976e4cef8b7bd673ae4dd65336a4da5ad167f8890c"
  },
  "acClone": {
    "entries": 35,
    "randomCalls": 18,
    "stateHash": "c738260ee175ca8e471222581b46fea405680fd1abaee0bb1f74e80eb91447a2",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "058c983f44c611a2b97700dc973c15abb161a342878a8bd4e857c8b03cd7e4ab"
  }
};
for(const [skill,talent] of [['acDis','acChance'],['acVoid','acDestiny'],['acGather','acCarve'],['acTeleport','acJump'],['acClone','acMirage']]){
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
    "entries": 47,
    "randomCalls": 29,
    "stateHash": "a364bb73e84e82b0027d3e03642d357d7a506d5c935cd6061b0eba8f0319ac9a",
    "randomHash": "bb978a5d003099d9951ca2fc9de7d96187c0f9d147622e2e97f88469bdcf0f24",
    "saveHash": "c0ceb6fac387dbc0ba21fad9ad55e6289a65c8deb82098908886633adf0159dc"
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
          attrs:[0,0,0,0,2,0,0,0,3,0],learned:{acGather:1},talents:['acCarve']});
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
        for(const key of (p.cls==='mistico'?[...(p.ecoSelfActive||p.copyAlly||p.copyEnemy?[]:[skill]),'acStar','echoBlow',talent==='ecoAdapt'?'acGather':'acDis','move','hit','rest']:['acStar','acGather','move','hit','rest'])){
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
      if(talent==='ecoAdapt')assert.ok(acted.some(([cls,key])=>cls==='mistico'&&key==='acGather'));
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
      attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acGather:1},talents:['acCarve']});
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
      stateHash:'de92c7e566de7f1a511b0d7dc8ff21fc7e59457909c111eae29b503993c7363c',
      randomHash:'1fbf329d994e08aa0e500e75888fdf787a523c2cd2c58063ce67f419e197b63a',
      saveHash:'3d54bb0de8a5c68a2e58361af6ae338b022a373732347fe16adac08b47bbed28',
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
      attrs:[0,0,2,0,0,0,0,0,3,0],learned:{acGather:1},talents:['acCarve']});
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
      stateHash:'e3f011db2da9aa3e15af269a7560ac8789cf7fc2d81449a3255fddb68c94e7b4',
      randomHash:'0fb7fa0b2bca376fdd29dce8e69f731fa60beffd385956e073cd32d162eeb507',
      saveHash:'2712a73d4e74b5779866108d1700c0df3f6fe78541eb424e511759af7a92bb4e',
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
