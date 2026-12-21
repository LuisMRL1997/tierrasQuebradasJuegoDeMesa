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
