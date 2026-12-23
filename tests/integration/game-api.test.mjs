import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const EXPECTED_ACTION_EQUIVALENCE = {
  entries:37,randomCalls:26,
  stateHash:'775aa8be3a7a6752b6267b43d98114c81f2ce7e8520a7d77fde6e0de93118b58',
  randomHash:'6413eeff220b172971c357e90850772f3b58edd94b6dbfc23e2a32b819c86675',
  saveHash:'8b96799fe81ea5d53050f98c5e1c800ed386a6e597c5903e9954ecc732cbe0d5'
};
import {createGame, startApp} from '../../js/game.mjs';

function fixture() {
  const calls = [];
  let confirmed = false;
  const nodes = new Map();
  function node() {
    return new Proxy({innerHTML:'',style:{},dataset:{},childNodes:[],
      querySelectorAll:()=>[],querySelector:()=>node(),
      classList:{add(){},remove(){},toggle(){}}}, {
      get(o,k) {
        if(k==='parentNode'||k==='parentElement')return node();
        return o[k]??(()=>{});
      }
    });
  }
  const document = {
    createElement:node,
    querySelector:k=>{if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},
    querySelectorAll:()=>[]
  };
  const platform = {
    document,window:{innerWidth:1000},
    getStorage:()=>({getItem:()=>null,setItem(){}}),
    makeId:()=> 'test-campaign',
    confirm:()=>confirmed,alert:message=>calls.push(message),
    schedule:()=>1,cancelSchedule(){},download(){}
  };
  let library, creator;
  const services = {
    shell:{page:0,show(){},go(){},report(){},tools:{append(){}}},
    battle:{reset(){},show(){},run(game,actor,label,action,refresh){action();refresh()}},
    combat:{checkpoint(){},actor(){},label(){},impact(){}},busy:()=>false,
    creator:{hero:0,reset(){},show(options){creator=options}},
    repo:{write(id,game,title){calls.push([id,structuredClone(game),title])}},library(options){library=options}
  };
  return {platform,services,calls,document,
    acceptExit:()=>{confirmed=true},get library(){return library},get creator(){return creator}};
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
      entries:97,randomCalls:32,
      stateHash:'201ca62ff17f9d6b137038a53e22a7be3e61d89ccf125754f815965303393eb3',
      randomHash:'e4383f00feae2d8729f34775aecbe32f2a0620719fb93c84f7479c0024410ca3',
      saveHash:'c7f318f7e8364ae33439120dc0e3cbb6e393c55f51dd5491c74cb5b8efbe5325'
    });
    assert.ok(acted.includes('pulse'));
  } finally {Math.random=originalRandom}
});

// Huella tomada ejecutando esta misma secuencia sobre el motor de la fase 5.2.
test('equivalencia 5.3: combate de Radiancia', () => {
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
      entries:87,randomCalls:27,
      stateHash:'d280d80466e7160ffb8545f6132131ea3421929379935001f5e22c5f4c7c56fe',
      randomHash:'cea81bf7379859011e002cedfa9c2247fda6bad9e6eb4f3a28e32f12cfdeea4c',
      saveHash:'e46578c7f6afda6f8fe5fd9b612db1e0b8c846c6540f8089eb597fcdb870ee44'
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
    "stateHash": "9c18b91bd8e40e50c186e4f3622fc0abed4e9dd27dd812b36d3b0bd847dfcf1b",
    "randomHash": "2f4ce3cbd1410c2ee55537414a56e1b9be1ac436daf9f1f3f9e2117b66ee44b5",
    "saveHash": "454218e504545a0cf5cff2bc1c0c8445342ccc83fec19ce2e3c3ac0353641c04"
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
    "stateHash": "d9d2309e4124961d2d43731dc58370200aac3cfdafb646996c767cf9ef28c3fc",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "8f81e75a7474eac9ed51be9fb348aee982cbf05534c14aa13f20ee409ca2f281"
  },
  "wild": {
    "entries": 93,
    "randomCalls": 31,
    "stateHash": "e6ae3e8cb75d4743177c9887a0415d5e14326a9a63ca6532f6676ef6bd06d783",
    "randomHash": "a16e9c82fba6c7223c92f248c353f2713a59e2ffc66266d50a154dfceb380cad",
    "saveHash": "ba800ef84288d0a21de246ea27e5952a8d038614f98e0349ff3fbc4462f58525"
  },
  "normality": {
    "entries": 51,
    "randomCalls": 24,
    "stateHash": "2b0c7f2a1cd6b78a487bbb0cffd29b9791d3cc96a2b25a3eb102b8a2b874a123",
    "randomHash": "c558f3c58b74bb599a6d5ad61b3585ab0f3cf1edb1715f6e092f6b687874a198",
    "saveHash": "6bf1b62d08be0c0ed31c937935346bef6e195cdc97f8df4b7b5f9605de1e4c37"
  },
  "distortion": {
    "entries": 42,
    "randomCalls": 22,
    "stateHash": "d0b27d5954d4bd3461f17d8e4d3e0a90a922af97f0fd2a533ab180434ccf7caf",
    "randomHash": "75df5f90e66cc0c4e353c790546772b40b860e0ad52c6063bfccf23db8b284ef",
    "saveHash": "b40815ceebace59f818763d7f5935ba8301f30e4e6e29f7b7ad4b60b0862f57e"
  }
};
const baryonSchools=[
  ['fire','fireball'], ['air','vortex'], ['water','waterlash'],
  ['earth','stonehit'], ['wild','poisonblade'], ['normality','protoray'],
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
      if(school!=='wild')assert.ok(acted.includes(standard));
      assert.deepEqual(result,baryonReference[school]);
    }finally{Math.random=originalRandom}
  });
}

// Referencia capturada antes de extraer Éter (fase 5.4).
const etherReference={
  "evshield": {
    "entries": 62,
    "randomCalls": 29,
    "stateHash": "5e06f3d6d1ebb6cc348b03f4ee5abebe88424e59d47e83c385a6f31353d2db3d",
    "randomHash": "bb978a5d003099d9951ca2fc9de7d96187c0f9d147622e2e97f88469bdcf0f24",
    "saveHash": "536d3f9737a09f3ab42f03df76e1ca5fbf802493ea386be50372bdb4e9db07af"
  },
  "evcrystal": {
    "entries": 37,
    "randomCalls": 30,
    "stateHash": "c7be31f297fca37828bc689562b39a106598e3d69ab07d397488e8b52776f102",
    "randomHash": "cf0f0d3055098a35a2f6d83c30898725a52546f5bc4f14ce57997d0bbcfdc243",
    "saveHash": "dd876e332959304dffe1a8788857773769f2136670dbb69a6d1c6f6e0fa5c8f2"
  },
  "evshock": {
    "entries": 15,
    "randomCalls": 18,
    "stateHash": "b45091aeaf2cfff2cb7fddbffeb3495f9e7367e769b1b119a2066f04435b27cf",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "288e0f95f70ab55697eb35126bc1a6f2a12740f61da59d3e1c0db3ae19bd31c8"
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

// Referencia de Arcano medida antes de la extracción.
const arcaneReference={
  "acDis": {
    "entries": 18,
    "randomCalls": 18,
    "stateHash": "dba9fdc5da7b419bdf10023306af90fbf1f0f34dcf09c22bc96c9addea20772f",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "964b8aca1ad9fb4810222fcca5476ed66fe1e8f4ba7d0500fdd7c63e77eb8342"
  },
  "acVoid": {
    "entries": 24,
    "randomCalls": 18,
    "stateHash": "7215a4da51589b4f758c70920336bc60ab5b5e955ea47c10ea8808fa6ade15e3",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "0665f5ead7b040d278b47165db52f836e14756f459026335d439d7c6e41c6bba"
  },
  "acGather": {
    "entries": 28,
    "randomCalls": 16,
    "stateHash": "3dfd4612b000c304eac3e1eeee3f5ab3487439ab60c77c90e286fc6aae2a95d4",
    "randomHash": "756bb1a584ee69ad53cbc9326a3b62237d3cca77cd2fbec64bec3eabf004ad82",
    "saveHash": "8befb3ee9d125a0f50273c4054e287d807b47bcb68f18275137c0666ca78a42e"
  },
  "acTeleport": {
    "entries": 30,
    "randomCalls": 18,
    "stateHash": "4c7ceac5a1aaf61fd0ad9bbd1bed3b5ca5c3c9e276faa23069499f45d668bfd6",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "d26f4b82960b81b7b7b033976e4cef8b7bd673ae4dd65336a4da5ad167f8890c"
  },
  "acClone": {
    "entries": 37,
    "randomCalls": 18,
    "stateHash": "791fa68487a02c5d090585023d56b00a2a2c64d229a8c9817bb4e50c9c96df54",
    "randomHash": "ae6f9d28984fad77835783b22f94cc8b9d7c46bd63b219605404d0a21d42b3f3",
    "saveHash": "cbf0e39b469fefaa7cb2d7773abf94227136fce6d48c41f24db0c3a83762da84"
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
        attrs:[0,0,0,0,2,0,0,0,3,0],
        learned:{[skill]:1},talents:[talent]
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
        for(const key of ['acStar',skill,'move','hit','rest']){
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

      const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
      const result={entries:trace.length,randomCalls:rolls.length,
        stateHash:digest(trace),randomHash:digest(rolls),saveHash:digest(f.calls)};
      assert.deepEqual(result,arcaneReference[skill]);
    }finally{Math.random=originalRandom}
  });
}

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
    "stateHash": "703bfb995c141004ea638b4ddfa330770aa2e4cd1e805b19c1bc7cd920d4c2df",
    "randomHash": "bb978a5d003099d9951ca2fc9de7d96187c0f9d147622e2e97f88469bdcf0f24",
    "saveHash": "32e50dbeb17c6af97bf4f84f73508fd872d869302c9be3c06525c2be22c562a6"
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
      stateHash:'040c3862728f0e68d0ba8c1e0f12a0caeec3aa3e630be8a1dde44014ff5374e3',
      randomHash:'1fbf329d994e08aa0e500e75888fdf787a523c2cd2c58063ce67f419e197b63a',
      saveHash:'f2886cd531a4b64999c3d1088b4b99b94e53d0f99ada1697e7a198c43de4360e',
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
      stateHash:'7a4c24a1d27c1be81c46135490fe92d0df0f86d7c011fc763bd04cfa4c4df7e2',
      randomHash:'0fb7fa0b2bca376fdd29dce8e69f731fa60beffd385956e073cd32d162eeb507',
      saveHash:'c7927ba1041eaeb8cf2493441e2a17e4fa43bb95f6ab57b26bf64ae09c9ff673',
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
