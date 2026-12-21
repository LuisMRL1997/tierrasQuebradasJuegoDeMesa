import test from 'node:test';
import assert from 'node:assert/strict';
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
