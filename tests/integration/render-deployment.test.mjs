import test from 'node:test';
import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';

const key='A'.repeat(43), origin='https://game.example';
function store() {
  let owner=null;
  let rooms={revision:0,checkpoint:null}, guests={revision:0,checkpoint:null};
  const create=(id)=>{
    function fenced(){if(owner!==id) throw new Error('writer replaced');}
    return {
      acquireLease:async()=>{if(owner!==null)return false;owner=id;return true;},
      renewLease:async()=>owner===id,
      releaseLease:async()=>{if(owner!==id)return false;owner=null;return true;},
      load:async()=>{fenced();return structuredClone(rooms);},
      loadGuests:async()=>{fenced();return structuredClone(guests);},
      commit:async(revision,checkpoint)=>{
        fenced();
        if(revision!==rooms.revision)return false;
        rooms={revision:revision+1,checkpoint:structuredClone(checkpoint)};
        return true;
      },
      commitGuests:async(revision,checkpoint)=>{
        fenced();
        if(revision!==guests.revision)return false;
        guests={revision:revision+1,checkpoint:structuredClone(checkpoint)};
        return true;
      }
    };
  };
  return {create,replace:id=>{owner=id;}};
}
function app(repository,limits){
  return createMultiplayerServer({mode:'render',renderEdge:true,allowedOrigins:[origin],
    accessKey:key,limits,roomPersistence:{repository,guestRepository:repository,rulesVersion:'test',leased:true}});
}
async function request(base,path,body,token,headers={}){
  return fetch(base+path,{method:body===undefined?'GET':'POST',
    headers:{Origin:origin,...headers,...(body===undefined?{}:{'Content-Type':'application/json'}),
      ...(token?{Authorization:'Bearer '+token}:{})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})});
}

test('solo un escritor alcanza HTTP y el siguiente restaura identidad y partida',async t=>{
  const storage=store();
  const first=app(storage.create('first')), second=app(storage.create('second'));
  t.after(()=>first.close());
  t.after(()=>second.close());
  const address=await first.listen({port:0,host:'0.0.0.0'});
  const base='http://127.0.0.1:'+address.port;
  await assert.rejects(second.listen({port:0,host:'0.0.0.0'}),{code:'PERSISTENCE_UNAVAILABLE'});
  assert.equal(await second.close(),true);
  const token=(await (await request(base,'/api/v1/guests',{accessKey:key})).json()).token;
  assert.ok(token);
  const command={protocol:1,commandId:'make',type:'room.create',payload:{name:'Test'}};
  const created=await (await request(base,'/api/v1/commands',command,token)).json();
  assert.equal(created.accepted,true);
  await first.close();
  const restored=app(storage.create('third'));
  t.after(()=>restored.close());
  const next=await restored.listen({port:0,host:'0.0.0.0'});
  const response=await request('http://127.0.0.1:'+next.port,'/api/v1/rooms/'+created.snapshot.id,undefined,token);
  assert.deepEqual((await response.json()).snapshot,created.snapshot);
});

test('Render mantiene alta privada, CORS y cuota compartida aunque falsifiquen XFF',async t=>{
  const storage=store();
  const server=app(storage.create('first'),{guestRequestsPerMinute:3});
  t.after(()=>server.close());
  const {port}=await server.listen({port:0,host:'0.0.0.0'});
  const base='http://127.0.0.1:'+port;
  const health=await request(base,'/health');
  assert.equal(health.status,200);
  assert.equal(health.headers.get('strict-transport-security'),'max-age=31536000');
  const denied=await request(base,'/api/v1/guests',{});
  assert.equal(denied.status,403);
  const badOrigin=await request(base,'/health',undefined,undefined,{Origin:'https://evil.example'});
  assert.equal(badOrigin.status,403);
  for(const ip of ['203.0.113.1','203.0.113.2']){
    const response=await request(base,'/api/v1/guests',{accessKey:key},undefined,{'X-Forwarded-For':ip});
    assert.equal(response.status,201);
    await response.json();
  }
  const limited=await request(base,'/api/v1/guests',{accessKey:key},undefined,{'X-Forwarded-For':'203.0.113.3'});
  assert.equal(limited.status,429);
});

test('un escritor reemplazado no confirma un comando y queda no disponible',async t=>{
  const storage=store();
  const server=app(storage.create('first'));
  t.after(()=>server.close());
  const {port}=await server.listen({port:0,host:'0.0.0.0'});
  const base='http://127.0.0.1:'+port;
  const token=(await (await request(base,'/api/v1/guests',{accessKey:key})).json()).token;
  storage.replace('other');
  const command={protocol:1,commandId:'make',type:'room.create',payload:{name:'Test'}};
  const response=await request(base,'/api/v1/commands',command,token);
  assert.equal(response.status,503);
  assert.equal((await response.json()).error,'PERSISTENCE_UNAVAILABLE');
  assert.equal((await request(base,'/health/ready')).status,503);
});

test('al caducar plazo local, readiness falla y se cierra SSE antes de seguir',async t=>{
  const storage=store(),repository=storage.create('first');
  let now=0;
  const server=createMultiplayerServer({mode:'render',renderEdge:true,allowedOrigins:[origin],
    accessKey:key,roomPersistence:{repository,leased:true,rulesVersion:'test',leaseClock:()=>now}});
  t.after(()=>server.close());
  const {port}=await server.listen({port:0,host:'0.0.0.0'});
  const base='http://127.0.0.1:'+port;
  const token=(await (await request(base,'/api/v1/guests',{accessKey:key})).json()).token;
  const made=await (await request(base,'/api/v1/commands',{
    protocol:1,commandId:'make',type:'room.create',payload:{name:'Test'}},token)).json();
  const stream=await request(base,'/api/v1/rooms/'+made.snapshot.id+'/events',undefined,token);
  const reader=stream.body.getReader();
  assert.equal((await reader.read()).done,false);
  now=50000;
  assert.equal((await request(base,'/health/ready')).status,503);
  assert.equal((await reader.read()).done,true);
  assert.equal((await request(base,'/health/live')).status,200);
  assert.equal((await request(base,'/api/v1/guests',{accessKey:key})).status,503);
});

test('Render no permite propietarios independientes de salas e invitados',()=>{
  const storage=store();
  assert.throws(()=>createMultiplayerServer({mode:'render',renderEdge:true,allowedOrigins:[origin],
    accessKey:key,roomPersistence:{repository:storage.create('rooms'),guestRepository:storage.create('guests'),
      rulesVersion:'test',leased:true}}),/mismo escritor/);
});
