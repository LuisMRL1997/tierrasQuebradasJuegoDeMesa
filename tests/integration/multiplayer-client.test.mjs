import test from 'node:test';
import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {createRoomClient} from '../../js/multiplayer/room-client.mjs';
import {releaseRoom} from '../../js/multiplayer/host-session.mjs';
import {createPresetHero, heroPresets} from '../../js/ui/multiplayer-presets.mjs';
import {createCommandSession} from '../../js/engine/command-session.mjs';

const wait = async predicate => {
  for(let i=0;i<400;i++){
    if(predicate())return;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.fail('No se sincronizaron los clientes');
};
const send = async (client,type,payload={})=>{
  const result=await client.send(type,payload);
  assert.ok(result.accepted,result.error);
  return result;
};

test('las fichas iniciales que ofrece el navegador son validadas por el motor real',()=>{
  const session=createCommandSession({randomSeed:7});
  for(const preset of heroPresets) assert.ok(session.validateCharacter(createPresetHero(preset.id,'Prueba')),preset.id);
});

test('dos clientes HTTP/SSE comparten sala, personajes, movimiento y turno', {timeout:15000}, async t=>{
  const app=createMultiplayerServer({roomOptions:{makeSeed:()=>7}});
  const address=await app.listen({port:0});
  const baseUrl='http://127.0.0.1:'+address.port;
  const a=createRoomClient({baseUrl}),b=createRoomClient({baseUrl});
  t.after(async()=>{a.dispose();b.dispose();await app.close();});
  const created=await send(a,'room.create',{name:'Luis'});
  await wait(()=>a.view().connection==='live');
  await send(b,'room.join',{name:'John',inviteCode:created.inviteCode});
  await wait(()=>a.view().snapshot.seq===2 && b.view().connection==='live');
  async function synchronized(client,type,payload){
    const result=await send(client,type,payload);
    await wait(()=>a.view().snapshot.seq===result.seq && b.view().snapshot.seq===result.seq);
    assert.deepEqual(a.view().snapshot,b.view().snapshot);
  }
  await synchronized(a,'party.setHero',{hero:createPresetHero('barbaro','Ada')});
  await synchronized(b,'party.setHero',{hero:createPresetHero('conjurador','Zoe')});
  await synchronized(a,'room.ready',{ready:true});
  await synchronized(b,'room.ready',{ready:true});
  await synchronized(a,'room.start');
  await synchronized(a,'game.startEncounter');
  const battle=a.view().snapshot;
  const actorId=battle.actorId;
  assert.ok(actorId);
  const owner=battle.assignments[actorId]===a.view().memberId?a:b;
  const other=owner===a?b:a;
  const rejected=await other.send('game.endTurn',{actorId});
  assert.equal(rejected.error,'NOT_YOUR_HERO');
  assert.deepEqual(other.view().snapshot,battle);
  const legal=await owner.targets(actorId,'move');
  assert.ok(legal.accepted && legal.targets.length);
  assert.equal(legal.seq,battle.seq);
  await synchronized(owner,'game.action',{actorId,action:'move',target:legal.targets[0]});
  await synchronized(owner,'game.endTurn',{actorId});
  await synchronized(a,'room.close');
  assert.equal(b.view().snapshot.status,'closed');
});

test('empezar de cero cierra la sala del anfitrión y solo suelta el asiento del invitado', {timeout:15000}, async t=>{
  const app=createMultiplayerServer({roomOptions:{makeSeed:()=>7}});
  const address=await app.listen({port:0});
  const baseUrl='http://127.0.0.1:'+address.port;
  const records=new Map();
  const open=name=>createRoomClient({baseUrl,sessionStore:{save:record=>records.set(name,structuredClone(record))}});
  const clients=[open('host'),open('guest'),open('a'),open('b'),open('c')];
  const [host,guest,guestCloser,hostCloser,lateCloser]=clients;
  t.after(async()=>{clients.forEach(client=>client.dispose());await app.close();});
  const created=await send(host,'room.create',{name:'Luis'});
  await wait(()=>host.view().connection==='live');
  await send(guest,'room.join',{name:'John',inviteCode:created.inviteCode});
  await wait(()=>host.view().snapshot.seq===2);
  assert.deepEqual(await releaseRoom(guestCloser,records.get('guest')),{released:true,owner:false});
  assert.notEqual(host.view().snapshot.status,'closed');
  assert.deepEqual(await releaseRoom(hostCloser,records.get('host')),{released:true,owner:true});
  await wait(()=>host.view().snapshot.status==='closed');
  assert.deepEqual(await releaseRoom(lateCloser,records.get('guest')),{released:true,owner:false});
});
