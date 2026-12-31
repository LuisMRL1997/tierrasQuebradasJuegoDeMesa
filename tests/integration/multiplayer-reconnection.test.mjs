import test from 'node:test';
import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {createDurableGuestRegistry} from '../../server/durable-guest-registry.mjs';
import {createRoomClient} from '../../js/multiplayer/room-client.mjs';
import {createPresetHero} from '../../js/ui/multiplayer-presets.mjs';

function repository() {
  let rooms={revision:0,checkpoint:null}, guests={revision:0,checkpoint:null};
  return {
    load:async()=>structuredClone(rooms),
    commit:async(revision,checkpoint)=>{
      if (revision!==rooms.revision)return false;
      rooms={revision:revision+1,checkpoint:structuredClone(checkpoint)};return true;
    },
    loadGuests:async()=>structuredClone(guests),
    commitGuests:async(revision,checkpoint)=>{
      if (revision!==guests.revision)return false;
      guests={revision:revision+1,checkpoint:structuredClone(checkpoint)};return true;
    }
  };
}
const wait=async(predicate,diagnostic=()=>({}))=>{
  const until=Date.now()+10000;
  while(Date.now()<until){if(predicate())return;await new Promise(r=>setTimeout(r,10));}
  assert.fail('Sin sincronización: '+JSON.stringify(diagnostic()));
};
const send=async(client,type,payload={})=>{
  const result=await client.send(type,payload);assert.equal(result.accepted,true,result.error);return result;
};
const options=repo=>({roomPersistence:{repository:repo,guestRepository:repo,rulesVersion:'test-10.5d'},
  roomOptions:{makeSeed:()=>7}});

test('invitado persistido antes de emitir token, caducidad y límite sobreviven al reinicio',async()=>{
  let now=1000;
  const repo=repository(), original=repo.commitGuests;
  let entered,release;
  const waiting=new Promise(r=>{entered=r;}), barrier=new Promise(r=>{release=r;});
  repo.commitGuests=async(...args)=>{entered();await barrier;return original(...args);};
  const create=()=>createDurableGuestRegistry({repository:repo,now:()=>now,ttlMs:100,maxGuests:1});
  const first=create();await first.initialize();
  let issued=false;
  const operation=first.issue().then(value=>{issued=true;return value;});
  await waiting;assert.equal(issued,false);release();
  const guest=await operation;
  const auth='Bearer '+guest.token, identity=first.authenticate(auth);
  const stored=await repo.loadGuests();
  assert.equal(stored.revision,1);
  assert.equal(JSON.stringify(stored).includes(guest.token),false);
  assert.equal(stored.checkpoint[0].subject,identity.subject);
  const second=create();await second.initialize();
  assert.deepEqual(second.authenticate(auth),identity);
  assert.equal(await second.issue(),null);
  now=1100;
  assert.equal(second.authenticate(auth),null);
  assert.ok(await second.issue());
  assert.equal((await repo.loadGuests()).checkpoint.length,1);
});

test('fallo incierto de identidad bloquea el servicio sin entregar la credencial',async()=>{
  const repo=repository(), original=repo.commitGuests;
  repo.commitGuests=async(...args)=>{await original(...args);throw new Error('red');};
  const first=createDurableGuestRegistry({repository:repo,now:()=>1000,ttlMs:100,maxGuests:2});
  await first.initialize();
  await assert.rejects(first.issue(),{code:'PERSISTENCE_UNAVAILABLE'});
  assert.equal(first.ready(),false);
  assert.equal((await repo.loadGuests()).revision,1);
  const next=createDurableGuestRegistry({repository:repo,now:()=>1000,ttlMs:100,maxGuests:2});
  await next.initialize();
  await assert.rejects(next.issue(),{code:'PERSISTENCE_UNAVAILABLE'});
});

test('dos jugadores recuperan combate después de reiniciar servidor y navegador, con ACK perdido', {timeout:30000},async t=>{
  const repo=repository();
  let app=createMultiplayerServer(options(repo));
  const address=await app.listen({port:0});
  const baseUrl='http://127.0.0.1:'+address.port;
  let a,b,guestCalls=0,lose=false,failResumeRead=false,resumeReadFailures=0;
  const records={};
  const commands=[];
  function make(who) {
    return createRoomClient({baseUrl,retryDelay:10,sessionStore:{save:record=>{records[who]=structuredClone(record);}},
      fetch:async(url,opt)=>{
        if(url.endsWith('/guests'))guestCalls++;
        if(failResumeRead && who==='b' && opt.method==='GET' && /\/rooms\/[^/]+$/.test(url)){
          failResumeRead=false;resumeReadFailures++;
          throw new TypeError('Socket del servidor anterior cerrado');
        }
        const result=await fetch(url,opt);
        if(url.endsWith('/commands')&&who==='a'){
          commands.push(JSON.parse(opt.body));
          if(lose){lose=false;await result.json();throw new Error('ACK perdido');}
        }
        return result;
      }});
  }
  a=make('a');b=make('b');
  t.after(async()=>{a?.dispose();b?.dispose();await app.close();});
  const created=await send(a,'room.create',{name:'Ada'});
  await wait(()=>a.view().connection==='live');
  const joined=await send(b,'room.join',{name:'Zoe',inviteCode:created.inviteCode});
  async function sync(client,type,payload={}){
    const ack=await send(client,type,payload);
    await wait(()=>[a,b].every(c=>c.view().snapshot?.seq===ack.seq&&c.view().connection==='live'));
  }
  await wait(()=>a.view().snapshot.seq===2&&b.view().connection==='live');
  await sync(a,'party.setHero',{hero:createPresetHero('barbaro','Ada')});
  await sync(b,'party.setHero',{hero:createPresetHero('conjurador','Zoe')});
  await sync(a,'room.ready',{ready:true});await sync(b,'room.ready',{ready:true});
  await sync(a,'room.start');await sync(a,'game.startEncounter');
  // Garantizar que Ada actúa antes de simular la pérdida de confirmación.
  if(a.view().snapshot.assignments[a.view().snapshot.actorId]!==a.view().memberId)
    await sync(b,'game.endTurn',{actorId:b.view().snapshot.actorId});
  const before=a.view().snapshot;
  lose=true;
  await assert.rejects(a.send('game.endTurn',{actorId:before.actorId}));
  const pending=structuredClone(records.a.pending);
  assert.equal(pending.expectedSeq,before.seq);
  await wait(()=>b.view().snapshot.seq===before.seq+1);
  a.dispose();b.dispose();await app.close();
  app=createMultiplayerServer(options(repo));
  await app.listen({port:address.port});
  a=make('a');b=make('b');
  failResumeRead=true;
  await a.resume(records.a);await b.resume(records.b);
  await wait(()=>b.view().connection==='live',()=>({
    connection:b.view().connection,error:b.view().error,seq:b.view().snapshot?.seq
  }));
  assert.equal(resumeReadFailures,1);
  assert.equal(b.view().snapshot.seq,before.seq+1);
  assert.equal(a.view().pending,true);
  assert.equal(a.view().snapshot,null);
  assert.equal(guestCalls,2);
  const receipt=await a.retry();
  assert.equal(receipt.seq,before.seq+1);
  assert.deepEqual(commands.at(-1),pending);
  await wait(()=>a.view().connection==='live');
  assert.deepEqual(a.view().snapshot,b.view().snapshot);
  assert.equal(a.view().memberId,created.memberId);
  assert.equal(b.view().memberId,joined.memberId);
  assert.equal(records.a.pending,null);
  assert.equal(guestCalls,2);
  assert.equal(a.view().snapshot.gameRevision,before.gameRevision+1);
  assert.equal(JSON.stringify(a.view()).includes(records.a.token),false);
  const closed=await send(a,'room.close');
  await wait(()=>b.view().snapshot.seq===closed.seq&&b.view().connection==='closed');
});
