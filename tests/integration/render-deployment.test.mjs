import test from 'node:test';
import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {request as httpRequest} from 'node:http';
import {Readable} from 'node:stream';
import {verifyDeployment} from '../../scripts/multiplayer/verify-deployment.mjs';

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

const railwayDomain='tq-beta.up.railway.app';
const railwayOrigin='https://'+railwayDomain;
const railwayHeaders={Host:railwayDomain,'X-Forwarded-Proto':'https'};
function railwayApp(repository,limits,rulesVersion='test') {
  return createMultiplayerServer({mode:'railway',railwayEdge:true,railwayDomain,
    allowedOrigins:[origin],accessKey:key,limits,
    roomPersistence:{repository,leased:true,rulesVersion}});
}

// Fetch de Node 24 reescribe Host; simular la solicitud HTTP que emite el edge
// con http.request para conservar exactamente las cabeceras del proveedor.
function edgeFetch(url,{method='GET',headers={},body,signal}={}) {
  return new Promise((resolve,reject)=>{
    const req=httpRequest(url,{method,headers,signal},res=>{
      const responseHeaders=new Headers();
      for (const [name,value] of Object.entries(res.headers)) {
        if (value!==undefined) responseHeaders.set(name,String(value));
      }
      const empty=res.statusCode===204||res.statusCode===304;
      if (empty) res.resume();
      resolve(new Response(empty?null:Readable.toWeb(res),{
        status:res.statusCode,headers:responseHeaders
      }));
    });
    req.on('error',reject);
    req.end(body);
  });
}
function railwayRequest(base,path,body,token,headers={}) {
  return edgeFetch(base+path,{method:body===undefined?'GET':'POST',
    headers:{Origin:origin,...headers,...(body===undefined?{}:{'Content-Type':'application/json'}),
      ...(token?{Authorization:'Bearer '+token}:{})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})});
}

test('Railway mantiene exclusividad, bloquea HTTP directo y comparte cuota de ingreso',async t=>{
  const storage=store();
  const first=railwayApp(storage.create('first'),{guestRequestsPerMinute:3});
  const second=railwayApp(storage.create('second'));
  t.after(()=>first.close());
  t.after(()=>second.close());
  const {port}=await first.listen({port:0,host:'0.0.0.0'});
  const base='http://127.0.0.1:'+port;
  await assert.rejects(second.listen({port:0,host:'0.0.0.0'}),{code:'PERSISTENCE_UNAVAILABLE'});
  assert.equal((await railwayRequest(base,'/api/v1/guests',{accessKey:key})).status,403);
  const health=await railwayRequest(base,'/health/ready',undefined,undefined,{Host:'healthcheck.railway.app'});
  assert.equal(health.status,200);
  assert.equal((await railwayRequest(base,'/api/v1/guests',{accessKey:key},undefined,
    {Host:'healthcheck.railway.app'})).status,403);
  assert.equal((await railwayRequest(base,'/api/v1/guests',{},undefined,railwayHeaders)).status,403);
  for (const ip of ['203.0.113.1','203.0.113.2']) {
    const response=await railwayRequest(base,'/api/v1/guests',{accessKey:key},undefined,
      {...railwayHeaders,'X-Forwarded-For':ip,'X-Real-IP':ip});
    assert.equal(response.status,201);
    await response.json();
  }
  assert.equal((await railwayRequest(base,'/api/v1/guests',{accessKey:key},undefined,
    {...railwayHeaders,'X-Forwarded-For':'203.0.113.3'})).status,429);
});

test('Railway conserva el registro anterior al publicar otro build en main',async t=>{
  const storage=store();
  const oldVersion='a'.repeat(40);
  const nextVersion='b'.repeat(40);
  const launch=(repository,version)=>{
    const instance=railwayApp(repository,undefined,version);
    t.after(()=>instance.close());
    return instance;
  };
  const old=launch(storage.create('old'),oldVersion);
  const {port}=await old.listen({port:0,host:'0.0.0.0'});
  const base='http://127.0.0.1:'+port;
  const token=(await (await railwayRequest(base,'/api/v1/guests',{accessKey:key},undefined,
    railwayHeaders)).json()).token;
  const created=await (await railwayRequest(base,'/api/v1/commands',{
    protocol:1,commandId:'make',type:'room.create',payload:{name:'Beta anterior'}
  },token,railwayHeaders)).json();
  assert.equal(created.accepted,true);

  const concurrent=launch(storage.create('concurrent'),nextVersion);
  await assert.rejects(concurrent.listen({port:0,host:'0.0.0.0'}),{code:'PERSISTENCE_UNAVAILABLE'});
  await concurrent.close();
  assert.equal(await old.close(),true);

  const incompatible=launch(storage.create('incompatible'),nextVersion);
  await assert.rejects(incompatible.listen({port:0,host:'0.0.0.0'}),{code:'PERSISTENCE_UNAVAILABLE'});
  await incompatible.close();

  const restored=launch(storage.create('restored'),oldVersion);
  const restoredAddress=await restored.listen({port:0,host:'0.0.0.0'});
  const response=await railwayRequest('http://127.0.0.1:'+restoredAddress.port,
    '/api/v1/rooms/'+created.snapshot.id,undefined,token,railwayHeaders);
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).snapshot,created.snapshot);
  assert.equal(await restored.close(),true);

  const fresh=launch(store().create('fresh'),nextVersion);
  const freshAddress=await fresh.listen({port:0,host:'0.0.0.0'});
  const newBase='http://127.0.0.1:'+freshAddress.port;
  assert.equal((await railwayRequest(newBase,'/health/ready',undefined,undefined,railwayHeaders)).status,200);
  assert.equal((await railwayRequest(newBase,'/api/v1/rooms/'+created.snapshot.id,
    undefined,token,railwayHeaders)).status,401);
});

test('smoke Railway comprueba el servidor HTTP/SSE real tras un edge simulado',async t=>{
  const storage=store();
  const server=railwayApp(storage.create('first'));
  t.after(()=>server.close());
  const {port}=await server.listen({port:0,host:'0.0.0.0'});
  const report=[];
  await verifyDeployment({serverOrigin:railwayOrigin,frontendOrigin:origin,accessKey:key,sse:true,
    report:value=>report.push(value),request:async(url,options)=>{
      const parsed=new URL(url);
      if (parsed.protocol==='http:')
        return new Response(null,{status:301,headers:{Location:railwayOrigin+parsed.pathname}});
      return edgeFetch('http://127.0.0.1:'+port+parsed.pathname+parsed.search,
        {...options,headers:{...options.headers,...railwayHeaders}});
    }});
  assert.equal(report.length,4);
});
