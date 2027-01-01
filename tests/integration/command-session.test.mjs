import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAP,WREQ,ARM,OFFHAND} from '../../js/data/catalogs.mjs';
import {createCommandSession} from '../../js/engine/command-session.mjs';
import {createGame} from '../../js/game.mjs';
import {createSeededRandom} from '../../js/systems/random-source.mjs';
import {fixture} from '../helpers/game-fixture.mjs';

const hero = overrides => ({
  name: 'Ada', cls: 'barbaro', portrait: 1, weapon: 0,
  attrs: [5,0,0,0,0,0,0,0,0,0], learned: {charge: 1}, talents: ['baIra'],
  ...overrides
});
const radiance = () => hero({
  name: 'Luz', cls: 'aruspice', attrs: [0,0,5,0,0,0,0,0,0,0],
  learned: {heal: 1}, talents: ['wildAruspice']
});
const baryon = () => hero({
  name: 'Zoe', cls: 'conjurador', attrs: [0,0,1,0,4,0,0,0,0,0],
  learned: {summon: 1}, talents: ['fire']
});
const ether = () => hero({
  name: 'Ena', cls: 'evocador', attrs: [0,0,1,0,4,0,0,0,0,0],
  learned: {evshock: 1}, talents: ['evPersist']
});
function source(seed) {
  const next = createSeededRandom(seed), rolls = [];
  return {rolls, random: () => { const n = next(); rolls.push(n); return n; }};
}
const create = party => ({type: 'game.create', party});
const start = {type: 'game.startEncounter'};
const action = (actorId, key, target) => ({type: 'game.action', actorId, action: key, target});
const end = actorId => ({type: 'game.endTurn', actorId});

function accept(session, command) {
  const before = session.status().revision;
  const result = session.dispatch(command);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.revision, before + 1);
  assert.deepEqual(result.snapshot, session.snapshot());
  return result.snapshot;
}
function reject(session, rolls, command, code) {
  const before = session.snapshot(), status = session.status(), randomCalls = rolls.length;
  assert.deepEqual(session.dispatch(command), {ok: false, code, revision: status.revision});
  assert.deepEqual(session.snapshot(), before);
  assert.deepEqual(session.status(), status);
  assert.equal(rolls.length, randomCalls);
}
function ready(party = [hero()], seed = 'fase-10.1') {
  const random = source(seed), session = createCommandSession({random: random.random});
  accept(session, create(party));
  accept(session, start);
  assert.equal(session.status().phase, 'battle');
  return {session, rolls: random.rolls};
}

test('la sesión de comandos valida el personaje inicial y solo expone copias', () => {
  const random = source(12), session = createCommandSession({random: random.random});
  const input = hero();
  const result = accept(session, create([input]));
  assert.equal(result.phase, 'camp');
  assert.equal(result.party[0].id, 'p0');
  assert.equal(result.party[0].level, 1);
  input.attrs.fill(99);
  input.learned.charge = 20;
  result.party[0].attrs.fill(88);
  assert.equal(session.snapshot().party[0].attrs[0], 5);
  assert.equal(session.snapshot().party[0].learned.charge, 1);
  assert.equal(session.status().actorId, null);
  reject(session, random.rolls, create([hero()]), 'INVALID_PHASE');
});

test('acepta las siete clases del creador y permite de uno a cuatro héroes', () => {
  const allClasses = [hero(), radiance(), baryon(), ether(),
    hero({cls:'encantador', weapon:3, attrs:[0,0,5,0,0,0,0,0,0,0], learned:{pulse:1}, talents:['enRapid']}),
    hero({cls:'arcanista', attrs:[0,0,2,0,0,0,0,0,3,0], learned:{acDis:1}, talents:['acPost']}),
    hero({cls:'mistico', attrs:[0,0,0,0,4,0,0,0,1,0], learned:{link:1}, talents:['echoBond']})
  ];
  for (const player of allClasses) {
    const session = createCommandSession({randomSeed: 1});
    const result = accept(session, create([player]));
    assert.equal(result.party[0].cls, player.cls);
  }
  for (let size = 1; size <= 4; size++) {
    const session = createCommandSession({randomSeed: size});
    assert.equal(accept(session, create(allClasses.slice(0, size))).party.length, size);
  }
});

test('las fichas inválidas no crean campaña ni consumen azar', () => {
  const random = source(42), session = createCommandSession({random: random.random});
  for (const party of [null, [], Array(5).fill(hero())]) reject(session, random.rolls, create(party), 'INVALID_PARTY');
  const malformed = [
    null, {}, hero({id:'p0'}), hero({level:100}), hero({hp:99999}), hero({gear:{armor:0}}),
    hero({name:'  '}), hero({cls:'constructor'}), hero({portrait:999}), hero({weapon:999}),
    hero({armor:999}), hero({offhand:'unknown'}),
    hero({attrs:[-1,6,0,0,0,0,0,0,0,0]}), hero({attrs:Array(10).fill(5)}),
    hero({attrs:[5]}), hero({attrs:[5,,,,,,,,,]}), hero({learned:{charge:99}}),
    hero({learned:{heal:1}}), hero({learned:{constructor:1}}), hero({learned:{charge:5}}),
    hero({learned:{}}), hero({talents:['unknown']}), hero({talents:['baIra','baIra']}),
    hero({talents:['baPower3']}), hero({learned:JSON.parse('{"__proto__":1}')})
  ];
  for (const candidate of malformed) reject(session, random.rolls, create([candidate]), 'INVALID_CHARACTER');
  reject(session, random.rolls, create([hero(), null]), 'INVALID_CHARACTER');
  accept(session, create([hero()]));
});

test('la pistola deja de ser exclusiva de los encantadores', () => {
  const session = createCommandSession({randomSeed:42});
  assert.equal(accept(session,create([hero({weapon:3})])).party[0].weapon,3);
});

test('rechaza comandos mal formados, fases incorrectas y actores ajenos', () => {
  const random = source(33), session = createCommandSession({random:random.random});
  reject(session, random.rolls, start, 'INVALID_PHASE');
  reject(session, random.rolls, end('p0'), 'INVALID_PHASE');
  reject(session, random.rolls, null, 'INVALID_COMMAND');
  reject(session, random.rolls, {type:'constructor'}, 'UNKNOWN_COMMAND');
  reject(session, random.rolls, {type:'game.startEncounter', stage:99}, 'INVALID_COMMAND');
  accept(session, create([hero(), hero({name:'Otro'})]));
  accept(session, start);
  const id = session.status().actorId;
  reject(session, random.rolls, start, 'INVALID_PHASE');
  reject(session, random.rolls, end('e0'), 'INVALID_ACTOR');
  reject(session, random.rolls, end(id==='p0'?'p1':'p0'), 'INVALID_ACTOR');
  reject(session, random.rolls, action('e0','move',{x:0,y:0}), 'INVALID_ACTOR');
  reject(session, random.rolls, action(id,'acOmni',{x:0,y:0}), 'UNSUPPORTED_ACTION');
  reject(session, random.rolls, action(id,{}, {x:0,y:0}), 'INVALID_COMMAND');
  for (const target of [null, {x:-1,y:0}, {x:10,y:0}, {x:0,y:1.5}, {x:'1',y:1}, {x:0,y:0,damage:100}]) {
    reject(session, random.rolls, action(id,'move',target), 'INVALID_TARGET');
  }
  const p = session.snapshot().party.find(p => p.id === id);
  reject(session, random.rolls, action(id,'hit',{x:p.x,y:p.y}), 'ILLEGAL_ACTION');
  assert.deepEqual(session.legalTargets('e0','move'), []);
  assert.deepEqual(session.legalTargets(id,'constructor'), []);
});

test('consultar objetivos es una lectura y un movimiento válido usa el motor', () => {
  const {session,rolls} = ready();
  const before = session.snapshot(), status = session.status(), count = rolls.length;
  const id = status.actorId;
  const targets = session.legalTargets(id,'move');
  assert.ok(targets.length);
  assert.deepEqual(session.legalTargets(id,'move'), targets);
  for (const key of session.supportedActions()) session.legalTargets(id,key);
  assert.deepEqual(session.snapshot(), before);
  assert.deepEqual(session.status(), status);
  assert.equal(rolls.length,count);
  const target = targets[0];
  const result = accept(session, action(id,'move',target));
  const player = result.party.find(p=>p.id===id);
  assert.equal(player.x,target.x);
  assert.equal(player.y,target.y);
  assert.ok(player.actions < before.party.find(p=>p.id===id).actions);
  if (!player.actions) reject(session, rolls, action(id,'move',target), 'ILLEGAL_ACTION');
});

test('dos sesiones reproducibles son independientes y devuelven el mismo historial', () => {
  const a = ready([hero(),radiance()], 91), b = ready([hero(),radiance()], 91);
  assert.deepEqual(a.session.snapshot(),b.session.snapshot());
  for (let i=0; i<10 && a.session.status().phase==='battle'; i++) {
    const id = a.session.status().actorId;
    const target = a.session.legalTargets(id,'move')[0];
    const command = target ? action(id,'move',target) : end(id);
    const untouched = b.session.snapshot();
    accept(a.session,command);
    assert.deepEqual(b.session.snapshot(),untouched);
    assert.deepEqual(accept(b.session,command),a.session.snapshot());
    assert.deepEqual(a.rolls,b.rolls);
  }
});

function browserSession(party, random) {
  const f = fixture();
  f.platform.random = random;
  const api = createGame(f.platform);
  api.mount(f.services);
  f.library.create();
  party.forEach((p,i) => {
    if (i) f.creator.add();
    const {armor = 1, offhand = 'none', ...data} = structuredClone(p);
    Object.assign(f.creator.party[i], data, {gear:{armor,relics:[],weaponLevels:{},armorLevels:{}},offhand});
  });
  f.creator.refresh();
  f.creator.start();
  return {api, f};
}

function equivalentBattle(party, seed, preference) {
  const first = source(seed), second = source(seed);
  const session = createCommandSession({random:first.random});
  const {api,f} = browserSession(party,second.random);
  assert.deepEqual(accept(session,create(party)),api.snapshot());
  f.document.querySelector('#go').onclick();
  const begun = accept(session,start);
  assert.deepEqual(first.rolls,second.rolls, 'azar inicial');
  assert.deepEqual(begun,api.snapshot());
  const executed = new Set();
  for(let i=0;i<64 && session.status().phase==='battle';i++){
    const state = session.snapshot(), id = session.status().actorId;
    const p = state.party.find(p => p.id === id);
    let command = end(id);
    for(const key of preference(p,i,executed)){
      const targets = session.legalTargets(id,key);
      if(!targets.length)continue;
      if(key==='move'){
        const distance = c => Math.min(...state.enemies.filter(e=>e.hp>0)
          .map(e=>Math.max(Math.abs(c.x-e.x),Math.abs(c.y-e.y))));
        targets.sort((a,b)=>distance(a)-distance(b));
        if(distance(targets[0])>=distance(p))continue;
      }
      command = action(id,key,targets[0]);
      break;
    }
    const before = session.snapshot();
    if(command.type==='game.action'){
      assert.equal(api.selectAction(command.action),true);
      if(!['rest','repair','collectStones'].includes(command.action)){
        assert.equal(api.canTarget(command.target.x,command.target.y),true);
        api.act(command.target.x,command.target.y);
      }
      executed.add(command.action);
    }else{
      api.endTurn();
      executed.add('endTurn');
    }
    assert.deepEqual(accept(session,command),api.snapshot(),JSON.stringify(command));
    assert.notDeepEqual(session.snapshot(),before,'El comando aceptado debe producir un efecto');
    assert.deepEqual(first.rolls,second.rolls,'Se conserva el orden exacto del azar');
  }
  assert.ok(executed.has('endTurn'));
  return executed;
}

test('equivalencia real con el navegador: movimiento, golpes y turnos', () => {
  const executed = equivalentBattle([hero(),hero({name:'Otro'})], 'combate-10.1',
    () => ['hit','charge','move']);
  for (const key of ['move','hit','charge','endTurn']) assert.ok(executed.has(key),key);
});

test('equivalencia real de las acciones personales, arrojadiza y técnicas de clase', () => {
  const executed = equivalentBattle([hero(),radiance(),baryon(),ether()], 'clases-10.1',
    (p,i,executed) => !executed.has('rest') ? ['rest'] :
      p.cls==='aruspice' ? ['heal','move'] :
      p.cls==='conjurador' ? ['fireball','move'] :
      p.cls==='evocador' ? ['evshock','move'] :
      ['charge','throwStone','repair','hit','move']);
  for (const key of ['rest','heal','fireball','evshock','throwStone']) {
    assert.ok(executed.has(key),key+' · '+[...executed]);
  }
});

test('un fallo inesperado invalida la sesión en vez de continuar una mutación parcial', () => {
  let failing = false;
  const session = createCommandSession({random:()=> {
    if(failing)throw Error('fallo de la fuente');
    return .5;
  }});
  accept(session,create([hero()]));
  failing = true;
  assert.deepEqual(session.dispatch(start),{ok:false,code:'SESSION_FAILED',revision:1});
  assert.equal(session.status().failed,true);
  assert.deepEqual(session.dispatch(end('p0')),{ok:false,code:'SESSION_FAILED',revision:1});
  assert.deepEqual(session.legalTargets('p0','move'),[]);
});

test('la reparación usa la acción personal original y rechaza objetivos ajenos', () => {
  const first = source(0), second = source(0);
  const session = createCommandSession({random:first.random});
  const {api,f} = browserSession([hero()],second.random);
  accept(session,create([hero()]));
  f.document.querySelector('#go').onclick();
  const before = accept(session,start);
  assert.deepEqual(before,api.snapshot());
  const id = session.status().actorId;
  const [target] = session.legalTargets(id,'repair');
  assert.ok(target);
  reject(session,first.rolls,action(id,'repair',{x:0,y:0}),'ILLEGAL_ACTION');
  assert.equal(api.selectAction('repair'),true);
  const after = accept(session,action(id,'repair',target));
  assert.deepEqual(after,api.snapshot());
  assert.ok(after.party[0].armorDur>before.party[0].armorDur);
  assert.deepEqual(first.rolls,second.rolls);
});

test('la fuente por sesión cubre también las estrellas y los encantamientos enemigos', () => {
  const original = Math.random;
  Math.random = () => { throw Error('Se utilizó el azar global'); };
  try {
    const {session} = ready([hero(),hero({name:'Otro'})], 'combate-10.1');
    const text = session.snapshot().log.join(' ');
    assert.match(text,/Lluvia de estrellas/);
    assert.match(text,/encanta el arma|encanta la armadura/);
    for(let i=0;i<5 && session.status().phase==='battle';i++){
      accept(session,end(session.status().actorId));
    }
  } finally {
    Math.random = original;
  }
});

function finishEncounter(session) {
  let deadActors = 0;
  for(let turn=0;turn<160 && session.status().phase==='battle';turn++){
    const {actorId} = session.status(), state = session.snapshot();
    const p = state.party.find(player=>player.id===actorId);
    if(p.hp<=0)deadActors++;
    const foes = state.enemies.filter(e=>e.hp>0);
    const distance = c => Math.min(...foes.map(e=>Math.max(Math.abs(c.x-e.x),Math.abs(c.y-e.y))));
    let command = end(actorId);
    for(const key of ['hit','charge','throwStone','move']){
      const targets = session.legalTargets(actorId,key);
      if(!targets.length)continue;
      if(key==='move'){
        targets.sort((a,b)=>distance(a)-distance(b));
        if(distance(targets[0])>=distance(p))continue;
      }else{
        const hp = c => foes.find(e=>e.x===c.x && e.y===c.y)?.hp??999;
        targets.sort((a,b)=>hp(a)-hp(b));
      }
      command = action(actorId,key,targets[0]);
      break;
    }
    accept(session,command);
  }
  assert.notEqual(session.status().phase,'battle','El encuentro debe finalizar');
  return deadActors;
}

const team = () => Array.from({length:4},(_,i) =>
  hero({name:'Ada '+i,attrs:[2,0,0,0,3,0,0,0,0,0]}));

test('un encuentro completo entrega la victoria, la progresión y el botín originales', () => {
  const {session,rolls} = ready(team(),3);
  const gold = session.snapshot().gold;
  finishEncounter(session);
  const state = session.snapshot();
  assert.equal(state.phase,'victory');
  assert.ok(state.enemies.every(e=>e.hp<=0));
  assert.ok(state.gold>gold);
  assert.ok(state.party.every(p=>p.level===2));
  assert.equal(state.resolvedEncounters.length,1);
  reject(session,rolls,end('p0'),'INVALID_PHASE');
  assert.equal(session.status().actorId,null);
});

test('la muerte del héroe en su turno no bloquea la sesión y una derrota admite reintento', () => {
  // El abrigo versátil tiene la protección/durabilidad que tenía el chaleco
  // anterior; sus +2 de Versatilidad no alcanzan un umbral con esta ficha.
  const {session} = ready(team().map(p=>({...p,armor:8})),24);
  assert.ok(finishEncounter(session)>0,'La secuencia debe incluir un actor muerto');

  const defeated = ready(team().map(p=>({...p,armor:8})),0);
  finishEncounter(defeated.session);
  assert.equal(defeated.session.status().phase,'lost');
  const stage = defeated.session.snapshot().stage;
  reject(defeated.session,defeated.rolls,end('p0'),'INVALID_PHASE');
  const retry = accept(defeated.session,start);
  assert.equal(retry.stage,stage);
  assert.equal(retry.phase,'battle');
});


test('la creación por comandos acepta equipo de 5 F y rechaza grados superiores',()=>{
  for(const cost of [5,7]){
    const weapon=WREQ.findIndex((n,i)=>n===cost&&WEAP[i][3]===1);
    const armor=ARM.findIndex(a=>a.req===cost);
    const offhand=Object.keys(OFFHAND).find(k=>OFFHAND[k].req===cost);
    for(const input of [hero({weapon}),hero({armor}),hero({offhand})]){
      const session=createCommandSession({randomSeed:42});
      const result=session.dispatch(create([input]));
      assert.equal(result.ok,cost===5);
      if(cost===7)assert.equal(result.code,'INVALID_CHARACTER');
    }
  }
});
