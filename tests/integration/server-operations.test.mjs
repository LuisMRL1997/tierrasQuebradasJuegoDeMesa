import test from 'node:test';
import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {createServerTelemetry} from '../../server/server-telemetry.mjs';

const deferred=()=>{
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {promise,resolve};
};
function repository(){
  let rooms={revision:0,checkpoint:null}, guests={revision:0,checkpoint:null};
  return {
    load:async()=>structuredClone(rooms),
    commit:async(revision,checkpoint)=>{
      if(revision!==rooms.revision) return false;
      rooms={revision:revision+1,checkpoint:structuredClone(checkpoint)};
      return true;
    },
    loadGuests:async()=>structuredClone(guests),
    commitGuests:async(revision,checkpoint)=>{
      if(revision!==guests.revision) return false;
      guests={revision:revision+1,checkpoint:structuredClone(checkpoint)};
      return true;
    }
  };
}
async function fixture(t,options={}){
  const logs=[];
  const telemetry=createServerTelemetry({level:'requests',write:entry=>logs.push(entry)});
  const app=createMultiplayerServer({telemetry,...options});
  const {port}=await app.listen({port:0});
  t.after(()=>app.close());
  const base='http://127.0.0.1:'+port;
  const request=(path,body,token)=>fetch(base+path,{
    method:body===undefined?'GET':'POST',
    headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),
      ...(token?{Authorization:'Bearer '+token}:{})},
    ...(body===undefined?{}:{body:JSON.stringify(body)})
  });
  const guest=async()=>(await (await request('/api/v1/guests',{})).json()).token;
  return {app,request,guest,logs};
}
const create={protocol:1,commandId:'command-secret',type:'room.create',payload:{name:'PRIVATE_NAME'}};

test('salud viva no confunde un fallo de persistencia con proceso muerto; logs sin datos privados',async t=>{
  const repo=repository();
  const {request,guest,logs}=await fixture(t,{roomPersistence:{repository:repo,rulesVersion:'ops-test'}});
  for(const path of ['/health','/health/ready','/health/live']){
    const response=await request(path);
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{ok:true,protocol:1});
  }
  const token=await guest();
  repo.commit=async()=>{throw new Error('PRIVATE_SECRET');};
  const failed=await request('/api/v1/commands',create,token);
  assert.equal(failed.status,503);
  await failed.json();
  assert.equal((await request('/health/ready')).status,503);
  assert.equal((await request('/health')).status,503);
  assert.equal((await request('/health/live')).status,200);
  assert.equal(logs.filter(entry=>entry.event==='persistence_unavailable').length,1);
  const serialized=JSON.stringify(logs);
  for(const secret of [token,'PRIVATE_NAME','PRIVATE_SECRET','command-secret'])
    assert.equal(serialized.includes(secret),false);
});

test('las nuevas rutas de salud conservan validación de proxy y de consulta',async t=>{
  const {app,request}=await fixture(t,{mode:'private',allowedOrigins:['https://game.example'],
    trustedProxies:['127.0.0.1'],accessKey:'Q'.repeat(43)});
  for(const path of ['/health/live','/health/ready']){
    assert.equal((await request(path)).status,403);
    const proxy={'X-Forwarded-Proto':'https','X-Forwarded-For':'203.0.113.1'};
    const address=(await request(path)).url;
    const valid=await fetch(address,{headers:proxy});
    assert.equal(valid.status,200);
    assert.deepEqual(await valid.json(),{ok:true,protocol:1});
    assert.equal((await fetch(address+'?unexpected=1',{headers:proxy})).status,404);
  }
  assert.equal(await app.close(),true);
});

test('apagado termina SSE y espera el commit en curso sin perder su ACK', {timeout:10000},async t=>{
  const repo=repository();
  const {app,request,guest}=await fixture(t,{roomPersistence:{repository:repo,rulesVersion:'ops-test'}});
  const token=await guest();
  const made=await (await request('/api/v1/commands',create,token)).json();
  const stream=await request('/api/v1/rooms/'+made.snapshot.id+'/events',undefined,token);
  const reader=stream.body.getReader();
  assert.equal((await reader.read()).done,false);
  const actualCommit=repo.commit;
  const entered=deferred(), release=deferred();
  repo.commit=async(...args)=>{
    entered.resolve();
    await release.promise;
    return actualCommit(...args);
  };
  const command={protocol:1,commandId:'close',type:'room.close',payload:{},
    roomId:made.snapshot.id,expectedSeq:made.seq};
  const response=request('/api/v1/commands',command,token);
  await entered.promise;
  const closing=app.close();
  assert.equal(app.close(),closing);
  let stopped=false;
  closing.then(()=>{stopped=true;});
  assert.equal((await reader.read()).done,true);
  assert.equal(stopped,false);
  release.resolve();
  const result=await (await response).json();
  assert.equal(result.accepted,true);
  assert.equal(await closing,true);
  assert.equal((await repo.load()).revision,2);
});

test('plazo de apagado agotado no declara confirmación del almacenamiento', {timeout:5000}, async t=>{
  const repo=repository();
  const {app,request,guest,logs}=await fixture(t,{shutdownTimeoutMs:50,
    roomPersistence:{repository:repo,rulesVersion:'ops-test'}});
  const token=await guest();
  const entered=deferred(),release=deferred();
  repo.commit=async()=>{entered.resolve();await release.promise;return true;};
  const pending=request('/api/v1/commands',create,token).catch(()=>null);
  await entered.promise;
  try {
    assert.equal(await app.close(),false);
    assert.ok(logs.some(entry=>entry.event==='shutdown_timeout'));
  } finally {
    release.resolve();
    await pending;
  }
});

test('el resumen operativo refleja streams reales y no expone detalles por HTTP',async t=>{
  const {app,request,guest}=await fixture(t);
  const token=await guest();
  const result=await (await request('/api/v1/commands',create,token)).json();
  const stream=await request('/api/v1/rooms/'+result.snapshot.id+'/events',undefined,token);
  const reader=stream.body.getReader();
  assert.equal((await reader.read()).done,false);
  assert.deepEqual(app.operationalStatus(),{ready:true,draining:false,
    activeStreams:1,pendingRooms:0,pendingGuests:0});
  assert.equal((await request('/metrics')).status,404);
  assert.equal(await app.close(),true);
  assert.equal(app.operationalStatus().activeStreams,0);
  assert.equal(app.operationalStatus().ready,false);
});

test('la CLI valida configuración sin conectar ni imprimir valores del entorno',async()=>{
  const {spawnSync}=await import('node:child_process');
  const env={...process.env};
  for(const key of Object.keys(env)){
    if(key.startsWith('TQ_')||key.startsWith('SUPABASE_')||key==='PORT') delete env[key];
  }
  const run=patch=>spawnSync(process.execPath,['server/start.mjs','--check-config'],{
    env:{...env,...patch},encoding:'utf8',timeout:5000
  });
  const clean=run({PORT:'12345'});
  assert.equal(clean.status,0,clean.stderr);
  assert.match(clean.stdout,/"event":"configuration_valid"/);
  const bad=run({TQ_ROOM_PERSISTENCE:'supabase',TQ_ROOM_RULES_VERSION:'test',
    SUPABASE_URL:'PRIVATE_URL_SECRET',SUPABASE_SECRET_KEY:'SECRET_PRIVATE_KEY'});
  assert.equal(bad.status,1);
  assert.match(bad.stdout,/"event":"configuration_invalid"/);
  assert.doesNotMatch(bad.stdout+bad.stderr,/PRIVATE_URL_SECRET|SECRET_PRIVATE_KEY/);
});

test('un apagado durante restauración impide que el proceso empiece a escuchar',async()=>{
  const repo=repository();
  const original=repo.load;
  const entered=deferred(),release=deferred();
  repo.load=async()=>{
    entered.resolve();
    await release.promise;
    return original();
  };
  const app=createMultiplayerServer({roomPersistence:{repository:repo,rulesVersion:'ops-test'}});
  const starting=app.listen({port:0});
  await entered.promise;
  const stopped=app.close();
  release.resolve();
  await assert.rejects(starting,/apagado/);
  assert.equal(await stopped,true);
  assert.equal(app.operationalStatus().ready,false);
});

test('SIGTERM real cierra el lanzador y registra que el drenaje ha finalizado',
  {skip:process.platform==='win32',timeout:15000},async t=>{
  const {createServer}=await import('node:net');
  const {spawn}=await import('node:child_process');
  const {once}=await import('node:events');
  const reservation=createServer();
  reservation.listen(0,'127.0.0.1');
  await once(reservation,'listening');
  const {port}=reservation.address();
  await new Promise(resolve=>reservation.close(resolve));
  const env={...process.env};
  for(const key of Object.keys(env)){
    if(key.startsWith('TQ_')||key.startsWith('SUPABASE_')||key==='PORT') delete env[key];
  }
  const child=spawn(process.execPath,['server/start.mjs'],{
    env:{...env,PORT:String(port),TQ_METRICS_INTERVAL_MS:'0'},stdio:['ignore','pipe','pipe']
  });
  const done=once(child,'close');
  t.after(()=>{if(child.exitCode===null&&child.signalCode===null) child.kill('SIGKILL');});
  let output='';
  const ready=deferred();
  child.stdout.on('data',data=>{
    output+=data;
    if(output.includes('"event":"startup_ready"')) ready.resolve();
  });
  await Promise.race([ready.promise,done.then(()=>{throw new Error('El lanzador terminó antes de escuchar');})]);
  const health=await fetch('http://127.0.0.1:'+port+'/health/ready');
  assert.equal(health.status,200);
  await health.json();
  child.kill('SIGTERM');
  assert.deepEqual(await done,[0,null]);
  assert.match(output,/"event":"shutdown_complete"/);
});
