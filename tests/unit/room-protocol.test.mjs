import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoomCommand, PROTOCOL_VERSION} from '../../js/multiplayer/room-protocol.mjs';

const message = (type,payload = {}, extra = {}) => ({
  protocol:PROTOCOL_VERSION,commandId:'command-1',roomId:'room-1',
  expectedSeq:2,type,payload,...extra
});

test('el protocolo acepta comandos de sala y genera una huella independiente del orden de claves', () => {
  const first = message('game.action',{actorId:'p0',action:'move',target:{x:1,y:2}});
  const second = {
    type:first.type, payload:{target:{y:2,x:1},action:'move',actorId:'p0'},
    roomId:first.roomId,expectedSeq:first.expectedSeq,commandId:first.commandId,protocol:first.protocol
  };
  const a = parseRoomCommand(first), b = parseRoomCommand(second);
  assert.equal(a.ok,true);
  assert.equal(b.ok,true);
  assert.equal(a.fingerprint,b.fingerprint);
  first.payload.target.x = 5;
  assert.equal(a.command.payload.target.x,1);
});

test('creación y unión tienen un contrato distinto de los comandos de sala', () => {
  const create = {protocol:1,commandId:'a',type:'room.create',payload:{name:'Luis'}};
  const join = {protocol:1,commandId:'b',type:'room.join',payload:{name:'John',inviteCode:'code-1'}};
  assert.equal(parseRoomCommand(create).ok,true);
  assert.equal(parseRoomCommand(join).ok,true);
  assert.equal(parseRoomCommand({...create,roomId:'test'}).error,'INVALID_COMMAND');
  assert.equal(parseRoomCommand({...join,expectedSeq:1}).error,'INVALID_COMMAND');
  assert.equal(parseRoomCommand(message('room.ready',{ready:true})).ok,true);
});

test('rechaza identidad, estado, propiedades desconocidas y valores no JSON', () => {
  const base = message('game.endTurn',{actorId:'p0'});
  for(const candidate of [
    null, [], {...base,playerId:'owner'}, {...base,expectedSeq:-1},
    {...base,expectedSeq:Infinity}, {...base,expectedSeq:1.5},
    {...base,commandId:' '}, {...base,roomId:'x'.repeat(129)},
    {...base,payload:{actorId:'p0',damage:99}},
    {...message('game.action',{actorId:'p0',action:'hit',target:{x:2,y:3,damage:99}})},
    {...base,payload:{actorId:()=>{}}},
    {...base,payload:JSON.parse('{"actorId":"p0","__proto__":{}}')},
    {...base,payload:{actorId:'p0', extra:undefined}},
    {...base,payload:Object.create({actorId:'p0'})}
  ]) assert.equal(parseRoomCommand(candidate).ok,false);
  assert.equal(parseRoomCommand({...base,protocol:2}).error,'UNSUPPORTED_PROTOCOL');
  assert.equal(parseRoomCommand({...base,type:'game.create'}).error,'UNKNOWN_COMMAND');
});

test('el contrato rechaza ciclos, accesores, arreglos incompletos y mensajes demasiado grandes', () => {
  let accessed=false;
  const accessor={get actorId(){accessed=true;return 'p0'}};
  assert.equal(parseRoomCommand(message('game.endTurn',accessor)).ok,false);
  assert.equal(accessed,false);
  const cyclic={};cyclic.self=cyclic;
  assert.equal(parseRoomCommand(message('party.setHero',{hero:cyclic})).ok,false);
  assert.equal(parseRoomCommand(message('party.setHero',{hero:{attrs:Array(10)}})).ok,false);
  assert.equal(parseRoomCommand(message('party.setHero',{hero:{name:'x'.repeat(17000)}})).ok,false);
  assert.equal(parseRoomCommand(message('room.ready',{ready:'true'})).ok,false);
});
