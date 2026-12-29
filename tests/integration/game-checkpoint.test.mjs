import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {createRoomService} from '../../js/multiplayer/room-service.mjs';
import {createRecoverableGame,restoreRecoverableGame} from '../../server/game-checkpoint.mjs';
import {createPresetHero} from '../../js/ui/multiplayer-presets.mjs';

const rulesVersion = 'test-build';
const options = {rulesVersion,randomSeed:7};
const json = value => JSON.parse(JSON.stringify(value));
const accept = (game,command) => {
  const result = game.dispatch(command);
  assert.ok(result.ok,JSON.stringify(result));
  return result;
};

function start(game) {
  accept(game,{type:'game.create',party:[
    createPresetHero('barbaro','Ada'),createPresetHero('conjurador','Zoe')
  ]});
  accept(game,{type:'game.startEncounter'});
}

function nextAction(game) {
  const {actorId} = game.status();
  for (const action of ['hit','fireball','charge','move']) {
    const [target] = game.legalTargets(actorId,action);
    if (target) return {type:'game.action',actorId,action,target};
  }
  return {type:'game.endTurn',actorId};
}

test('recupera un encuentro, conserva revisión y reproduce la continuación del azar',()=>{
  const original = createRecoverableGame(options);
  start(original);
  for (let i=0;i<8;i++) {
    assert.equal(original.status().phase,'battle');
    const command = i%3===2 ? {type:'game.endTurn',actorId:original.status().actorId} : nextAction(original);
    accept(original,command);
  }
  const checkpoint = json(original.checkpoint());
  assert.equal(checkpoint.revision,10);
  assert.ok(checkpoint.randomCalls>0);
  const restored = restoreRecoverableGame(checkpoint,{rulesVersion});
  assert.deepEqual(restored.status(),original.status());
  assert.deepEqual(restored.snapshot(),original.snapshot());
  assert.deepEqual(restored.checkpoint(),original.checkpoint());
  const untouched = restored.checkpoint();
  let turns = 0;
  for (let i=0;i<20 && original.status().phase==='battle';i++) {
    const command = i%2 ? {type:'game.endTurn',actorId:original.status().actorId} : nextAction(original);
    if (command.type==='game.endTurn') turns++;
    assert.deepEqual(original.legalTargets(original.status().actorId,'move'),restored.legalTargets(restored.status().actorId,'move'));
    const result = accept(original,command);
    if (!i) assert.deepEqual(restored.checkpoint(),untouched);
    assert.deepEqual(accept(restored,command),result);
    assert.deepEqual(restored.checkpoint(),original.checkpoint());
  }
  assert.ok(turns>0);
  assert.ok(original.checkpoint().randomCalls>checkpoint.randomCalls);
});

test('recupera un lobby vacío y un refugio y mantiene las copias independientes',()=>{
  const original = createRecoverableGame(options);
  const empty = restoreRecoverableGame(json(original.checkpoint()),{rulesVersion});
  assert.deepEqual(empty.status(),original.status());
  const party = [createPresetHero('barbaro','Ada')];
  accept(original,{type:'game.create',party});
  party[0].name='Otro';
  const expected = original.checkpoint();
  const copy = original.checkpoint();
  copy.commands[0].party[0].name='Corrupto';
  assert.deepEqual(original.checkpoint(),expected);
  // Simular que JSONB devuelve claves en otro orden sin cambiar los arrays.
  const reordered = JSON.parse(JSON.stringify(expected,(_key,value)=>
    value && typeof value==='object' && !Array.isArray(value) ?
      Object.fromEntries(Object.entries(value).reverse()) : value));
  const restored = restoreRecoverableGame(reordered,{rulesVersion});
  assert.deepEqual(restored.snapshot(),original.snapshot());
  assert.deepEqual(accept(restored,{type:'game.startEncounter'}),accept(original,{type:'game.startEncounter'}));
});

test('rechazos y consultas no entran en el historial; la semilla no aparece en respuestas',()=>{
  const game = createRecoverableGame(options);
  start(game);
  const before = game.checkpoint();
  const response = game.dispatch({type:'game.endTurn',actorId:'no-es-el-actor'});
  assert.equal(response.code,'INVALID_ACTOR');
  for (const action of game.supportedActions()) game.legalTargets(game.status().actorId,action);
  assert.deepEqual(game.checkpoint(),before);
  for (const publicValue of [game.status(),game.snapshot(),response]) {
    assert.equal(Object.hasOwn(publicValue,'randomSeed'),false);
    assert.equal(Object.hasOwn(publicValue,'commands'),false);
  }
});

test('rechaza versión distinta, historial truncado o alterado y resultado no reproducible',()=>{
  const game = createRecoverableGame(options);
  start(game);
  const checkpoint = game.checkpoint();
  assert.throws(()=>restoreRecoverableGame(checkpoint,{rulesVersion:'other-build'}),/versión/i);
  for (const alter of [
    copy=>copy.schemaVersion=0,
    copy=>copy.revision++,
    copy=>copy.commands.pop(),
    copy=>copy.commands[0].party[0].name='Otro',
    copy=>copy.commands[1]={type:'game.endTurn',actorId:'p0'},
    copy=>copy.randomCalls++,
    copy=>copy.stateHash='0'.repeat(64),
    copy=>copy.randomSeed=null
  ]) {
    const copy = json(checkpoint);
    alter(copy);
    assert.throws(()=>restoreRecoverableGame(copy,{rulesVersion}));
  }
});

test('el límite de historial bloquea antes de ejecutar otro comando',()=>{
  const game = createRecoverableGame({...options,maxCommands:2});
  start(game);
  const before = game.checkpoint();
  assert.equal(game.dispatch({type:'game.endTurn',actorId:game.status().actorId}).code,'CHECKPOINT_CAPACITY');
  assert.deepEqual(game.checkpoint(),before);
  assert.throws(()=>restoreRecoverableGame(before,{rulesVersion,maxCommands:1}),/límite/i);
  assert.throws(()=>createRecoverableGame({rulesVersion}),/semilla/i);
});


test('una instancia Node nueva restaura el JSON y continúa el combate',()=>{
  const game = createRecoverableGame(options);
  start(game);
  accept(game,{type:'game.endTurn',actorId:game.status().actorId});
  const checkpoint = game.checkpoint();
  const command = {type:'game.endTurn',actorId:game.status().actorId};
  const moduleUrl = new URL('../../server/game-checkpoint.mjs',import.meta.url).href;
  const child = spawnSync(process.execPath,['--input-type=module','-e',`
    import {readFileSync} from 'node:fs';
    import {restoreRecoverableGame} from ${JSON.stringify(moduleUrl)};
    const {checkpoint,rulesVersion,command} = JSON.parse(readFileSync(0,'utf8'));
    const game = restoreRecoverableGame(checkpoint,{rulesVersion});
    const result = game.dispatch(command);
    process.stdout.write(JSON.stringify({result,checkpoint:game.checkpoint()}));
  `],{input:JSON.stringify({checkpoint,rulesVersion,command}),encoding:'utf8',timeout:30000,maxBuffer:1024*1024});
  assert.equal(child.status,0,child.stderr || String(child.error ?? ''));
  const result = accept(game,command);
  assert.deepEqual(JSON.parse(child.stdout),json({result,checkpoint:game.checkpoint()}));
});

test('la sala de tres jugadores admite el adaptador y solo publica su proyección',()=>{
  let game, id=0, commandId=0;
  const service = createRoomService({
    makeId:kind=>kind+'-'+(++id),makeSeed:()=>7,
    createSession:({randomSeed})=>{
      game = createRecoverableGame({rulesVersion,randomSeed});
      return game;
    }
  });
  const subjects = ['luis','camilo','kevin'];
  function dispatch(subject,type,payload={},scope={}) {
    const response = service.dispatch(subject,{
      protocol:1,commandId:'command-'+(++commandId),type,payload,...scope
    });
    assert.ok(response.accepted,JSON.stringify(response));
    return response;
  }
  const created = dispatch(subjects[0],'room.create',{name:'Luis'});
  const roomId = created.snapshot.id;
  for (const subject of subjects.slice(1)) {
    dispatch(subject,'room.join',{name:subject,inviteCode:created.inviteCode});
  }
  function send(subject,type,payload={}) {
    return dispatch(subject,type,payload,{roomId,expectedSeq:service.snapshot(subject,roomId).seq});
  }
  for (const [index,subject] of subjects.entries()) {
    const cls = ['barbaro','conjurador','evocador'][index];
    send(subject,'party.setHero',{hero:createPresetHero(cls,subject)});
    send(subject,'room.ready',{ready:true});
  }
  send(subjects[0],'room.start');
  const result = send(subjects[0],'game.startEncounter');
  assert.equal(result.snapshot.game.party.length,3);
  assert.equal(result.snapshot.gameRevision,game.checkpoint().revision);
  assert.deepEqual(restoreRecoverableGame(json(game.checkpoint()),{rulesVersion}).snapshot(),result.snapshot.game);
  for (const subject of subjects) {
    const snapshot = service.snapshot(subject,roomId).snapshot;
    assert.deepEqual(snapshot,result.snapshot);
    const serialized = JSON.stringify(snapshot);
    for (const secret of ['randomSeed','randomCalls','stateHash','commands','rulesVersion']) {
      assert.ok(!serialized.includes('"'+secret+'":'),secret);
    }
  }
});
