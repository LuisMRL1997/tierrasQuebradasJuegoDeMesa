import test from 'node:test';
import assert from 'node:assert/strict';
import {createDurableRoomService} from '../../server/durable-room-service.mjs';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {createPresetHero} from '../../js/ui/multiplayer-presets.mjs';

const options={rulesVersion:'immutable-test-1',makeSeed:()=>13,now:()=>1000};
const copy=value=>structuredClone(value);
const deferred=()=>{
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {promise,resolve};
};
const command=(id,type,payload={},scope={})=>({protocol:1,commandId:id,type,payload,...scope});

function memoryRepository() {
  let row={revision:0,checkpoint:null}, guests={revision:0,checkpoint:null};
  const store={
    async load(){return copy(row);},
    async loadGuests(){return copy(guests);},
    async commitGuests(expected,checkpoint){
      if(expected!==guests.revision)return false;
      guests={revision:expected+1,checkpoint:copy(checkpoint)};return true;
    },
    async commit(expected,checkpoint) {
      if (expected!==row.revision) return false;
      row={revision:expected+1,checkpoint:copy(checkpoint)};
      return true;
    }
  };
  return store;
}
function service(repository,extra={}) {
  return createDurableRoomService({repository,roomOptions:options,...extra});
}
const run=(app,subject,cmd,complete=value=>value)=>app.run('dispatch',[subject,cmd],complete);
const snapshot=(app,subject,id)=>app.run('snapshot',[subject,id],value=>value);
const unavailable={status:503,code:'PERSISTENCE_UNAVAILABLE'};

test('commit de estado y recibo precede a publicación, lecturas y comandos siguientes', async()=>{
  const repository=memoryRepository(), originalCommit=repository.commit;
  const entered=deferred(), release=deferred();
  let gated=false;
  repository.commit=async(...args)=>{
    if (gated) {entered.resolve(); await release.promise; gated=false;}
    return originalCommit(...args);
  };
  const app=service(repository);
  await app.initialize();
  const created=await run(app,'host',command('create','room.create',{name:'Ada'}));
  const id=created.snapshot.id;
  const join=command('join','room.join',{name:'John',inviteCode:created.inviteCode});
  gated=true;
  let published=false;
  const joining=run(app,'guest',join,result=>{
    published=true;
    assert.equal(app.snapshot('host',id).seq,2);
    return result;
  });
  await entered.promise;
  assert.equal(published,false);
  assert.throws(()=>app.snapshot('host',id),unavailable);
  assert.equal((await repository.load()).revision,1);
  let read=false;
  const queued=snapshot(app,'host',id).then(result=>{read=true;return result;});
  await Promise.resolve();
  assert.equal(read,false);
  release.resolve();
  const joined=await joining;
  assert.equal(published,true);
  assert.equal((await queued).seq,2);
  assert.equal((await repository.load()).revision,2);

  const retry=await run(app,'guest',join);
  assert.deepEqual(retry,joined);
  assert.equal((await repository.load()).revision,2,'no se vuelve a guardar el mismo recibo');

  // También se guardan rechazos idempotentes, aunque no cambie la secuencia.
  const stale=command('stale','room.ready',{ready:true},{roomId:id,expectedSeq:1});
  const rejected=await run(app,'host',stale);
  assert.equal(rejected.error,'STALE_SEQ');
  assert.equal((await repository.load()).revision,3);
  const restored=service(repository);
  await restored.initialize();
  assert.deepEqual(await run(restored,'host',stale),rejected);
  assert.equal((await snapshot(restored,'host',id)).seq,2);
});

for (const afterCommit of [false,true]) {
  test('fallo '+(afterCommit?'después':'antes')+' del commit impide publicación y recupera solo lo durable',async()=>{
    const repository=memoryRepository(), originalCommit=repository.commit;
    const app=service(repository);
    await app.initialize();
    const cmd=command('create','room.create',{name:'Ada'});
    let published=false;
    repository.commit=async(...args)=>{
      if (afterCommit) await originalCommit(...args);
      throw new Error('simulated network error');
    };
    await assert.rejects(run(app,'host',cmd,()=>{published=true;}),unavailable);
    assert.equal(published,false);
    assert.equal(app.ready(),false);
    await assert.rejects(run(app,'host',cmd),unavailable);
    assert.equal((await repository.load()).revision,afterCommit?1:0);
    repository.commit=originalCommit;
    const restored=service(repository);
    await restored.initialize();
    const result=await run(restored,'host',cmd);
    assert.equal(result.accepted,true);
    assert.equal((await repository.load()).revision,1);
    assert.deepEqual(await run(restored,'host',cmd),result);
  });
}

test('la comparación de revisión impide que un escritor obsoleto sobrescriba otro',async()=>{
  const repository=memoryRepository();
  const first=service(repository), second=service(repository);
  await Promise.all([first.initialize(),second.initialize()]);
  const created=await run(first,'host',command('first','room.create',{name:'Ada'}));
  await assert.rejects(run(second,'other',command('other','room.create',{name:'John'})),unavailable);
  assert.equal(second.ready(),false);
  const restored=service(repository);
  await restored.initialize();
  assert.equal((await snapshot(restored,'host',created.snapshot.id)).accepted,true);
  assert.equal((await repository.load()).revision,1);
});

test('la recuperación falla cerrada ante una versión de reglas diferente',async()=>{
  const repository=memoryRepository();
  const first=service(repository);
  await first.initialize();
  await run(first,'host',command('first','room.create',{name:'Ada'}));
  const wrong=service(repository,{roomOptions:{...options,rulesVersion:'other'}});
  await assert.rejects(wrong.initialize(),unavailable);
  assert.equal(wrong.ready(),false);
  assert.equal((await repository.load()).revision,1);
});

test('la recuperación falla cerrada ante un hash alterado',async()=>{
  const repository=memoryRepository();
  const first=service(repository);
  await first.initialize();
  await run(first,'host',command('first','room.create',{name:'Ada'}));
  const read=repository.load;
  repository.load=async()=>{
    const row=await read();
    row.checkpoint.stateHash='0'.repeat(64);
    return row;
  };
  const corrupted=service(repository);
  await assert.rejects(corrupted.initialize(),unavailable);
  assert.equal(corrupted.ready(),false);
});

test('tres jugadores recuperan combate real y recibo de una acción después de respuesta perdida',async()=>{
  const repository=memoryRepository(), originalCommit=repository.commit;
  const app=service(repository);
  await app.initialize();
  const accepted=result=>{assert.equal(result.accepted,true,JSON.stringify(result));return result;};
  let index=0;
  const created=accepted(await run(app,'host',command('make','room.create',{name:'Ada'})));
  const id=created.snapshot.id;
  const subjects=['host','guest','third'];
  const members={[created.memberId]:'host'};
  for (const subject of subjects.slice(1)) {
    const joined=accepted(await run(app,subject,command('join-'+subject,
      'room.join',{name:subject,inviteCode:created.inviteCode})));
    members[joined.memberId]=subject;
  }
  async function send(subject,type,payload={}) {
    const seq=(await snapshot(app,subject,id)).seq;
    return accepted(await run(app,subject,command('c-'+(++index),type,payload,{roomId:id,expectedSeq:seq})));
  }
  for (const [subject,cls] of [['host','barbaro'],['guest','conjurador'],['third','evocador']]) {
    await send(subject,'party.setHero',{hero:createPresetHero(cls,subject)});
    await send(subject,'room.ready',{ready:true});
  }
  await send('host','room.start');
  await send('host','game.startEncounter');
  const before=(await snapshot(app,'host',id)).snapshot;
  const actorId=before.actorId, subject=members[before.assignments[actorId]];
  const targets=await app.run('legalTargets',[subject,id,actorId,'move'],value=>value);
  assert.equal(targets.accepted,true);
  const target=targets.targets[0];
  const cmd=target?command('lost','game.action',{actorId,action:'move',target},
    {roomId:id,expectedSeq:before.seq}):
    command('lost','game.endTurn',{actorId},{roomId:id,expectedSeq:before.seq});
  const previous=await repository.load();
  repository.commit=async(...args)=>{
    assert.equal(await originalCommit(...args),true);
    throw new Error('lost response after commit');
  };
  await assert.rejects(run(app,subject,cmd),unavailable);
  const committed=await repository.load();
  assert.equal(committed.revision,previous.revision+1);
  repository.commit=originalCommit;
  const restored=service(repository);
  await restored.initialize();
  const receipt=accepted(await run(restored,subject,cmd));
  assert.equal(receipt.seq,before.seq+1);
  assert.equal(receipt.snapshot.gameRevision,before.gameRevision+1);
  assert.deepEqual(await repository.load(),committed);
  for (const member of subjects)
    assert.deepEqual((await snapshot(restored,member,id)).snapshot,receipt.snapshot);
  assert.equal((await snapshot(restored,'stranger',id)).error,'NOT_MEMBER');
});

test('la cola acotada vuelve a comprobar credenciales antes de ejecutar',async()=>{
  const repository=memoryRepository(), originalCommit=repository.commit;
  const app=service(repository,{maxPending:2});
  await app.initialize();
  const entered=deferred(), release=deferred();
  repository.commit=async(...args)=>{entered.resolve();await release.promise;return originalCommit(...args);};
  const first=run(app,'host',command('first','room.create',{name:'Ada'}));
  await entered.promise;
  let mustReject=false;
  const second=app.run('dispatch',['guest',command('second','room.create',{name:'John'})],
    value=>value,()=>{assert.equal(mustReject,true);throw new Error('expired');});
  await assert.rejects(run(app,'third',command('third','room.create',{name:'Maya'})),{status:503,code:'SERVICE_BUSY'});
  mustReject=true;
  release.resolve();
  await first;
  await assert.rejects(second,/expired/);
  assert.equal(app.ready(),true);
  assert.equal((await repository.load()).revision,1);
});

test('servidor HTTP: SSE y ACK esperan al commit; un fallo no filtra el estado no confirmado',
  {timeout:15000},async t=>{
  const repository=memoryRepository(), originalCommit=repository.commit;
  const app=createMultiplayerServer({roomPersistence:{repository,rulesVersion:options.rulesVersion}});
  const address=await app.listen({port:0});
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+address.port;
  async function request(path,token,body) {
    return fetch(base+path,{
      method:body===undefined?'GET':'POST',
      headers:{...(token?{Authorization:'Bearer '+token}:{}),
        ...(body===undefined?{}:{'Content-Type':'application/json'})},
      ...(body===undefined?{}:{body:JSON.stringify(body)})
    });
  }
  const guest=async()=> (await (await request('/api/v1/guests',null,{})).json()).token;
  const host=await guest(), other=await guest();
  const created=await (await request('/api/v1/commands',host,command('create','room.create',{name:'Ada'}))).json();
  assert.equal(created.accepted,true);
  const path='/api/v1/rooms/'+created.snapshot.id;
  const controller=new AbortController();
  t.after(()=>controller.abort());
  const stream=await fetch(base+path+'/events',{headers:{Authorization:'Bearer '+host},signal:controller.signal});
  assert.equal(stream.status,200);
  const reader=stream.body.getReader(), decoder=new TextDecoder();
  let buffered='';
  async function next() {
    while (true) {
      const split=buffered.indexOf('\n\n');
      if (split>=0) {
        const block=buffered.slice(0,split);
        buffered=buffered.slice(split+2);
        const data=block.split('\n').find(line=>line.startsWith('data: '));
        if (data) return JSON.parse(data.slice(6));
      } else {
        const {done,value}=await reader.read();
        if (done) return null;
        buffered+=decoder.decode(value,{stream:true});
      }
    }
  }
  assert.equal((await next()).seq,1);
  const entered=deferred(), release=deferred();
  repository.commit=async(...args)=>{
    entered.resolve();
    await release.promise;
    return originalCommit(...args);
  };
  const join=command('join','room.join',{name:'John',inviteCode:created.inviteCode});
  let ack=false,event=false;
  const joining=request('/api/v1/commands',other,join).then(async response=>{
    ack=true;
    return response.json();
  });
  const emitted=next().then(value=>{event=true;return value;});
  await entered.promise;
  await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal(ack,false);
  assert.equal(event,false);
  assert.equal((await repository.load()).revision,1);
  release.resolve();
  assert.equal((await joining).seq,2);
  assert.equal((await emitted).seq,2);
  assert.equal((await repository.load()).revision,2);

  repository.commit=async()=>{throw new Error('storage offline');};
  const failed=await request('/api/v1/commands',host,command('close','room.close',{},{
    roomId:created.snapshot.id,expectedSeq:2
  }));
  assert.equal(failed.status,503);
  assert.equal((await failed.json()).error,'PERSISTENCE_UNAVAILABLE');
  assert.equal(await next(),null);
  assert.equal((await request('/health')).status,503);
  assert.equal((await request(path,host)).status,503);
  assert.equal((await repository.load()).revision,2);
});
