import test from 'node:test';
import assert from 'node:assert/strict';
import {createConnection} from 'node:net';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';

const origin = 'http://127.0.0.1:8000';
const hero = name => ({
  name,cls:'barbaro',portrait:1,weapon:0,attrs:[5,0,0,0,0,0,0,0,0,0],
  learned:{charge:1},talents:['baIra']
});

async function fixture(t, options = {}) {
  const app = createMultiplayerServer({roomOptions:{makeSeed:()=>13},...options});
  const address = await app.listen({port:0});
  const base = 'http://127.0.0.1:'+address.port;
  t.after(() => app.close());
  let n=0;
  const command = (type,payload={},scope={}) => ({
    protocol:1,commandId:'c-'+(++n),type,payload,...scope
  });
  async function request(path,{token,body,headers={},method=body===undefined?'GET':'POST'}={}) {
    const response=await fetch(base+path,{
      method,headers:{...(token?{Authorization:'Bearer '+token}:{}),
        ...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},
      ...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})
    });
    const data=response.status===204?null:await response.json();
    return {status:response.status,headers:response.headers,data};
  }
  const guest=async()=> {
    const response=await request('/api/v1/guests',{body:{}});
    assert.equal(response.status,201,JSON.stringify(response.data));
    assert.match(response.data.token,/^[\w-]{43}$/);
    return response.data.token;
  };
  const dispatch=(token,body)=>request('/api/v1/commands',{token,body});
  const create=(token,name='Luis')=>dispatch(token,command('room.create',{name}));
  const join=(token,inviteCode)=>dispatch(token,command('room.join',{name:'John',inviteCode}));
  const snapshot=(token,id)=>request('/api/v1/rooms/'+id,{token});
  const send=async(token,roomId,type,payload={},seq)=>{
    const expectedSeq=seq??(await snapshot(token,roomId)).data.seq;
    return dispatch(token,command(type,payload,{roomId,expectedSeq}));
  };
  async function subscribe(token,roomId) {
    const controller=new AbortController();
    const response=await fetch(base+'/api/v1/rooms/'+roomId+'/events',{
      headers:{Authorization:'Bearer '+token},signal:controller.signal
    });
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),/^text\/event-stream/);
    const reader=response.body.getReader(), decoder=new TextDecoder();
    let buffer='';
    const close=()=>controller.abort();
    t.after(close);
    async function next() {
      while(true) {
        const separator=buffer.indexOf('\n\n');
        if(separator>=0) {
          const block=buffer.slice(0,separator);
          buffer=buffer.slice(separator+2);
          const data=block.split('\n').find(line=>line.startsWith('data: '));
          if(data) return JSON.parse(data.slice(6));
          continue;
        }
        const {done,value}=await reader.read();
        if(done) return null;
        buffer+=decoder.decode(value,{stream:true});
      }
    }
    return {next,close};
  }
  return {base,request,guest,dispatch,create,join,snapshot,send,subscribe,command};
}
function ok(response) {
  assert.equal(response.status,200,JSON.stringify(response.data));
  assert.equal(response.data.accepted,true,JSON.stringify(response.data));
  return response.data;
}
function denied(response,error,status=200) {
  assert.equal(response.status,status,JSON.stringify(response.data));
  assert.equal(response.data.error,error);
}
async function twoPlayers(f) {
  const host=await f.guest(), guest=await f.guest();
  const created=ok(await f.create(host));
  const joined=ok(await f.join(guest,created.inviteCode));
  return {host,guest,roomId:created.snapshot.id,hostMemberId:created.memberId,guestMemberId:joined.memberId};
}

test('la red asigna identidades opacas, comprueba credenciales y rechaza suplantación', async t=>{
  const f=await fixture(t);
  const a=await f.guest(), b=await f.guest();
  assert.notEqual(a,b);
  denied(await f.create(undefined),'UNAUTHORIZED',401);
  denied(await f.create('invalid'),'UNAUTHORIZED',401);
  const created=ok(await f.create(a));
  assert.equal(JSON.stringify(created).includes(a),false);
  denied(await f.snapshot(b,created.snapshot.id),'NOT_MEMBER');
  denied(await f.dispatch(b,{...f.command('room.create',{name:'Otro'}),subject:a}),'INVALID_COMMAND');
  denied(await f.request('/api/v1/guests',{body:{subject:'host'}}),'INVALID_REQUEST',400);
  denied(await f.request('/api/v1/rooms/'+created.snapshot.id+'?token='+a),'UNAUTHORIZED',401);
});

test('dos clientes reciben estados sincronizados, y el motor valida el turno y la acción una sola vez', {timeout:15000}, async t=>{
  const f=await fixture(t);
  const host=await f.guest(), guest=await f.guest();
  const created=ok(await f.create(host)), id=created.snapshot.id;
  const stream=await f.subscribe(host,id);
  assert.equal((await stream.next()).snapshot.seq,1);
  const joined=ok(await f.join(guest,created.inviteCode));
  assert.equal((await stream.next()).snapshot.seq,2);
  const other=await f.subscribe(guest,id);
  assert.equal((await other.next()).snapshot.seq,2);
  for(const [token,name] of [[host,'Ada'],[guest,'Borin']]) {
    const chosen=ok(await f.send(token,id,'party.setHero',{hero:hero(name)}));
    assert.deepEqual((await stream.next()).snapshot,chosen.snapshot);
    assert.deepEqual((await other.next()).snapshot,chosen.snapshot);
    const ready=ok(await f.send(token,id,'room.ready',{ready:true}));
    assert.equal((await stream.next()).snapshot.seq,ready.seq);
    assert.equal((await other.next()).snapshot.seq,ready.seq);
  }
  denied(await f.send(guest,id,'room.start'),'FORBIDDEN');
  const started=ok(await f.send(host,id,'room.start'));
  assert.equal((await stream.next()).snapshot.seq,started.seq);
  assert.equal((await other.next()).snapshot.seq,started.seq);
  const battle=ok(await f.send(host,id,'game.startEncounter'));
  assert.equal((await stream.next()).snapshot.seq,battle.seq);
  assert.equal((await other.next()).snapshot.seq,battle.seq);
  const actorId=battle.snapshot.actorId;
  const own=battle.snapshot.assignments[actorId]===joined.memberId?guest:host;
  const notOwn=own===host?guest:host;
  denied(await f.send(notOwn,id,'game.endTurn',{actorId}),'NOT_YOUR_HERO');
  denied(await f.request('/api/v1/rooms/'+id+'/targets?actorId='+actorId+'&action=move',{token:notOwn}),'NOT_YOUR_HERO');
  const query=ok(await f.request('/api/v1/rooms/'+id+'/targets?actorId='+actorId+'&action=move',{token:own}));
  assert.ok(query.targets.length);
  const req=f.command('game.action',{actorId,action:'move',target:query.targets[0]},{roomId:id,expectedSeq:battle.seq});
  const moved=ok(await f.dispatch(own,req));
  assert.equal(moved.seq,battle.seq+1);
  assert.deepEqual((await stream.next()).snapshot,moved.snapshot);
  assert.deepEqual((await other.next()).snapshot,moved.snapshot);
  assert.deepEqual(ok(await f.dispatch(own,req)),moved);
  const ended=ok(await f.send(own,id,'game.endTurn',{actorId}));
  assert.deepEqual((await stream.next()).snapshot,ended.snapshot);
  assert.deepEqual((await other.next()).snapshot,ended.snapshot);
  assert.deepEqual(ok(await f.snapshot(host,id)).snapshot,ok(await f.snapshot(guest,id)).snapshot);
});

test('comandos simultáneos con la misma secuencia se serializan sin mutación doble', async t=>{
  const f=await fixture(t);
  const {host,guest,roomId}=await twoPlayers(f);
  const seq=(await f.snapshot(host,roomId)).data.seq;
  const first=f.command('party.setHero',{hero:hero('Ada')},{roomId,expectedSeq:seq});
  const second=f.command('party.setHero',{hero:hero('Borin')},{roomId,expectedSeq:seq});
  const responses=await Promise.all([f.dispatch(host,first),f.dispatch(guest,second)]);
  assert.equal(responses.filter(r=>r.data.accepted).length,1);
  assert.equal(responses.find(r=>!r.data.accepted).data.error,'STALE_SEQ');
  assert.equal((await f.snapshot(host,roomId)).data.seq,seq+1);
});

test('las suscripciones no filtran salas ajenas ni continúan después de abandonar', {timeout:10000}, async t=>{
  const f=await fixture(t);
  const {host,guest,roomId}=await twoPlayers(f);
  const stranger=await f.guest();
  denied(await f.request('/api/v1/rooms/'+roomId+'/events',{token:stranger}),'NOT_MEMBER');
  const stream=await f.subscribe(guest,roomId);
  assert.equal((await stream.next()).snapshot.seq,2);
  ok(await f.send(guest,roomId,'room.leave'));
  assert.equal((await stream.next()).error,'NOT_MEMBER');
  assert.equal(await stream.next(),null);
  denied(await f.snapshot(guest,roomId),'NOT_MEMBER');
  assert.equal(ok(await f.snapshot(host,roomId)).snapshot.members.length,1);
});

test('la reconexión de transporte obtiene el snapshot vigente con el mismo token', {timeout:10000}, async t=>{
  const f=await fixture(t);
  const {host,guest,roomId}=await twoPlayers(f);
  const old=await f.subscribe(guest,roomId);
  assert.equal((await old.next()).snapshot.seq,2);
  old.close();
  const changed=ok(await f.send(host,roomId,'party.setHero',{hero:hero('Ada')}));
  const current=await f.subscribe(guest,roomId);
  assert.deepEqual((await current.next()).snapshot,changed.snapshot);
});

test('origen, preflight, cuerpo JSON, tamaño y rutas tienen límites explícitos', async t=>{
  const f=await fixture(t);
  const health=await f.request('/health',{headers:{Origin:origin}});
  assert.equal(health.status,200);
  assert.equal(health.headers.get('access-control-allow-origin'),origin);
  denied(await f.request('/health',{headers:{Origin:'https://example.invalid'}}),'ORIGIN_FORBIDDEN',403);
  const preflight=await f.request('/api/v1/commands',{method:'OPTIONS',headers:{
    Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'
  }});
  assert.equal(preflight.status,204);
  assert.match(preflight.headers.get('access-control-allow-headers'),/Authorization/i);
  denied(await f.request('/api/v1/guests',{body:'{' }),'INVALID_JSON',400);
  denied(await f.request('/api/v1/guests',{body:{},headers:{'Content-Type':'text/plain'}}),'UNSUPPORTED_MEDIA_TYPE',415);
  denied(await f.request('/api/v1/guests',{body:{name:'x'.repeat(40000)}}),'PAYLOAD_TOO_LARGE',413);
  denied(await f.request('/missing'),'NOT_FOUND',404);
});

test('invitaciones y credenciales caducan, y las altas tienen un límite temporal', async t=>{
  let now=1000;
  const f=await fixture(t,{now:()=>now,invitationTtlMs:1000,guestTtlMs:3000,limits:{guestRequestsPerMinute:2}});
  const host=await f.guest(), guest=await f.guest();
  const created=ok(await f.create(host));
  denied(await f.request('/api/v1/guests',{body:{}}),'RATE_LIMIT',429);
  now=2000;
  denied(await f.join(guest,created.inviteCode),'ROOM_UNAVAILABLE');
  now=4000;
  denied(await f.snapshot(host,created.snapshot.id),'UNAUTHORIZED',401);
});

test('la capacidad de sala y recibos se acota sin perder deduplicación', async t=>{
  const f=await fixture(t,{limits:{maxRooms:1,maxReceipts:2}});
  const host=await f.guest(), guest=await f.guest();
  const create=f.command('room.create',{name:'Luis'});
  const made=ok(await f.dispatch(host,create));
  denied(await f.create(guest),'ROOM_CAPACITY');
  denied(await f.join(guest,made.inviteCode),'SERVICE_CAPACITY');
  assert.deepEqual(ok(await f.dispatch(host,create)),made);
});

test('una actualización de otra sala no se publica al suscriptor', {timeout:10000}, async t=>{
  const f=await fixture(t);
  const a=await f.guest(), b=await f.guest();
  const first=ok(await f.create(a)), second=ok(await f.create(b));
  const stream=await f.subscribe(a,first.snapshot.id);
  assert.equal((await stream.next()).snapshot.id,first.snapshot.id);
  ok(await f.send(b,second.snapshot.id,'party.setHero',{hero:hero('Borin')}));
  const chosen=ok(await f.send(a,first.snapshot.id,'party.setHero',{hero:hero('Ada')}));
  assert.deepEqual((await stream.next()).snapshot,chosen.snapshot);
});

test('la credencial caducada deja de recibir instantáneas incluso en un stream abierto', {timeout:10000}, async t=>{
  let now=1000;
  const f=await fixture(t,{now:()=>now,guestTtlMs:1000,heartbeatMs:20});
  const host=await f.guest();
  const made=ok(await f.create(host));
  const stream=await f.subscribe(host,made.snapshot.id);
  assert.equal((await stream.next()).snapshot.seq,1);
  now=2000;
  assert.equal((await stream.next()).error,'UNAUTHORIZED');
  assert.equal(await stream.next(),null);
});

test('una sala fallida transmite la última instantánea confirmada y no el estado parcial', {timeout:10000}, async t=>{
  let fail=false;
  const {createCommandSession}=await import('../../js/engine/command-session.mjs');
  const f=await fixture(t,{roomOptions:{makeSeed:()=>13,createSession:options=>{
    const game=createCommandSession(options);
    return {...game,dispatch(command){
      const result=game.dispatch(command);
      return fail?{ok:false,code:'SESSION_FAILED',revision:game.status().revision}:result;
    }};
  }}});
  const {host,guest,roomId}=await twoPlayers(f);
  for (const [token,name] of [[host,'Ada'],[guest,'Borin']]) {
    ok(await f.send(token,roomId,'party.setHero',{hero:hero(name)}));
    ok(await f.send(token,roomId,'room.ready',{ready:true}));
  }
  ok(await f.send(host,roomId,'room.start'));
  const battle=ok(await f.send(host,roomId,'game.startEncounter')).snapshot;
  const stream=await f.subscribe(guest,roomId);
  assert.deepEqual((await stream.next()).snapshot,battle);
  fail=true;
  const own=battle.actorId==='p0'?host:guest;
  denied(await f.send(own,roomId,'game.endTurn',{actorId:battle.actorId}),'ROOM_FAILED');
  const failed=(await stream.next()).snapshot;
  assert.equal(failed.status,'failed');
  assert.equal(failed.seq,battle.seq+1);
  assert.equal(failed.gameRevision,battle.gameRevision);
  assert.deepEqual(failed.game,battle.game);
});

test('un cuerpo transmitido por fragmentos también respeta el límite real de bytes', async t=>{
  const f=await fixture(t);
  const chunks=[Buffer.alloc(20000,120),Buffer.alloc(20000,120)];
  const body=(async function*(){for(const chunk of chunks) yield chunk;})();
  const response=await fetch(f.base+'/api/v1/guests',{
    method:'POST',headers:{'Content-Type':'application/json'},body,duplex:'half'
  });
  assert.equal(response.status,413);
  assert.equal((await response.json()).error,'PAYLOAD_TOO_LARGE');
});

test('la desconexión durante un cuerpo incompleto no detiene el servidor', async t=>{
  const f=await fixture(t);
  await new Promise((resolve,reject)=>{
    const socket=createConnection({host:'127.0.0.1',port:Number(new URL(f.base).port)});
    socket.once('error',reject);
    socket.once('close',resolve);
    socket.once('connect',()=>{
      socket.write('POST /api/v1/guests HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\n{',()=>socket.destroy());
    });
  });
  assert.equal((await f.request('/health')).status,200);
});

test('modo privado: acceso a invitados bajo proxy explícito, clave y orígenes sin suplantación', async t=>{
  const key='Q'.repeat(43), httpsOrigin='https://game.example';
  const f=await fixture(t,{mode:'private',trustedProxies:['127.0.0.1'],
    allowedOrigins:[httpsOrigin],accessKey:key});
  const proxy={'X-Forwarded-Proto':'https','X-Forwarded-For':'203.0.113.8',Origin:httpsOrigin};
  denied(await f.request('/health'),'HTTPS_REQUIRED',403);
  denied(await f.request('/health',{headers:{...proxy,'X-Forwarded-Proto':'http'}}),'HTTPS_REQUIRED',403);
  denied(await f.request('/health',{headers:{...proxy,'X-Forwarded-For':'203.0.113.8, 127.0.0.1'}}),'INVALID_PROXY',403);
  denied(await f.request('/api/v1/guests',{headers:proxy,body:{}}),'ACCESS_DENIED',403);
  const wrong=await f.request('/api/v1/guests',{headers:proxy,body:{accessKey:'Z'.repeat(43)}});
  denied(wrong,'ACCESS_DENIED',403);
  assert.equal(JSON.stringify(wrong.data).includes(key),false);
  const issued=await f.request('/api/v1/guests',{headers:proxy,body:{accessKey:key}});
  assert.equal(issued.status,201);
  assert.ok(issued.headers.get('strict-transport-security'));
  assert.equal(JSON.stringify(issued.data).includes(key),false);
  denied(await f.request('/api/v1/commands',{headers:proxy,token:key,
    body:f.command('room.create',{name:'Ada'})}),'UNAUTHORIZED',401);
  const made=ok(await f.request('/api/v1/commands',{headers:proxy,token:issued.data.token,
    body:f.command('room.create',{name:'Ada'})}));
  assert.equal(made.snapshot.members.length,1);
  denied(await f.request('/health',{headers:{...proxy,Origin:'https://other.example'}}),'ORIGIN_FORBIDDEN',403);
});

test('cuota global de invitados se aplica a distintas IP del proxy; salud no agota el presupuesto global',async t=>{
  const key='P'.repeat(43);
  const f=await fixture(t,{mode:'private',trustedProxies:['127.0.0.1'],allowedOrigins:['https://game.example'],
    accessKey:key,limits:{globalGuestRequestsPerMinute:2,globalRequestsPerMinute:3}});
  const headers=ip=>({'X-Forwarded-Proto':'https','X-Forwarded-For':ip});
  for (const ip of ['203.0.113.1','203.0.113.2'])
    assert.equal((await f.request('/api/v1/guests',{headers:headers(ip),body:{accessKey:key}})).status,201);
  denied(await f.request('/api/v1/guests',{headers:headers('203.0.113.3'),body:{accessKey:key}}),'RATE_LIMIT',429);
  assert.equal((await f.request('/health',{headers:headers('203.0.113.4')})).status,200);
  denied(await f.request('/missing',{headers:headers('203.0.113.4')}),'RATE_LIMIT',429);
});

test('el cuerpo lento se corta sin procesarlo, y el proceso sigue saludable', {timeout:5000}, async t=>{
  const f=await fixture(t,{limits:{bodyTimeoutMs:100}});
  const response=await new Promise((resolve,reject)=>{
    const socket=createConnection({host:'127.0.0.1',port:Number(new URL(f.base).port)});
    let raw='';
    socket.setEncoding('utf8');
    socket.once('error',reject);
    socket.on('data',data=>{raw+=data;});
    socket.once('end',()=>{socket.destroy();resolve(raw);});
    socket.once('connect',()=>{
      socket.write('POST /api/v1/guests HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: 100\r\n\r\n{');
    });
    t.after(()=>socket.destroy());
  });
  assert.match(response,/HTTP\/1\.1 408/);
  assert.match(response,/REQUEST_TIMEOUT/);
  assert.equal((await f.request('/health')).status,200);
  denied(await f.request('/api/v1/guests',{body:{},headers:{'Content-Encoding':'gzip'}}),'UNSUPPORTED_MEDIA_TYPE',415);
});

test('un código de sala basta para entrar, y la identidad que concede no sirve para nada más', async t=>{
  const f=await fixture(t,{mode:'local',accessKey:'k'.repeat(40)});
  const byKey=await f.request('/api/v1/guests',{body:{accessKey:'k'.repeat(40)}});
  const owner=byKey.data.token;
  const room=(await f.create(owner)).data;
  assert.match(room.inviteCode,/^[0-9A-HJKMNP-TV-Z]{10}$/);
  denied(await f.request('/api/v1/guests',{body:{}}),'ACCESS_DENIED',403);
  denied(await f.request('/api/v1/guests',{body:{inviteCode:'0000000000'}}),'ROOM_UNAVAILABLE',403);
  const friend=(await f.request('/api/v1/guests',{body:{inviteCode:room.inviteCode}})).data.token;
  denied(await f.create(friend),'ROOM_SCOPE',403);
  const other=(await f.create(owner,'Otra')).data;
  denied(await f.join(friend,other.inviteCode),'ROOM_SCOPE',403);
  denied(await f.snapshot(friend,other.snapshot.id),'ROOM_SCOPE',403);
  assert.equal((await f.join(friend,'ZZZZZZZZZZ')).data.error,'ROOM_UNAVAILABLE');
  assert.equal((await f.join(friend,room.inviteCode)).data.accepted,true);
  denied(await f.send(friend,room.snapshot.id,'room.invite',{open:false}),'FORBIDDEN');
  const renewed=(await f.send(owner,room.snapshot.id,'room.invite',{open:true})).data;
  assert.notEqual(renewed.inviteCode,room.inviteCode);
  denied(await f.request('/api/v1/guests',{body:{inviteCode:room.inviteCode}}),'ROOM_UNAVAILABLE',403);
  const closed=(await f.send(owner,room.snapshot.id,'room.invite',{open:false})).data;
  denied(await f.request('/api/v1/guests',{body:{inviteCode:closed.inviteCode}}),'INVITE_EXPIRED',403);
});

test('la posición en vivo la publica solo quien controla un héroe y no se guarda',async t=> {
  const {request,guest,dispatch,send,subscribe,command,snapshot}=await fixture(t);
  const owner=await guest();
  const stranger=await guest();
  const created=(await dispatch(owner,command('room.createCampaign',{name:'Ana'}))).data;
  const id=created.snapshot.id;
  const pose={scenario:'alveric-office',x:1,z:2,rotation:90,moving:true};
  const publish=(token,body)=>request('/api/v1/rooms/'+id+'/presence',{token,body});
  assert.equal((await publish(owner,pose)).data.error,'INVALID_ROOM_PHASE');
  await send(owner,id,'party.setHero',{hero:hero('Ada')});
  await send(owner,id,'room.ready',{ready:true});
  await send(owner,id,'room.start');
  const stream=await subscribe(owner,id);
  t.after(()=>stream.close());
  const before=(await snapshot(owner,id)).data;
  assert.equal((await publish(owner,pose)).data.accepted,true);
  let event=await stream.next();
  while(event && !event.presence) event=await stream.next();
  assert.deepEqual(event.presence,{heroId:'p0',...pose});
  assert.equal((await publish(owner,{...pose,hero:'p1'})).status,400);
  assert.equal((await publish(stranger,pose)).data.accepted,false);
  assert.deepEqual((await snapshot(owner,id)).data,before);
});

test('la posición en vivo no gasta el cupo de órdenes de quienes comparten dirección',async t=>{
  const {request,guest,command,dispatch}=await fixture(t,{limits:{requestsPerMinute:4,globalRequestsPerMinute:4,
    presenceRequestsPerMinute:6}});
  const owner=await guest();
  const id=(await dispatch(owner,command('room.createCampaign',{name:'Ana'}))).data.snapshot.id;
  const pose={scenario:'alveric-office',x:1,z:2,rotation:90,moving:true};
  const publish=()=>request('/api/v1/rooms/'+id+'/presence',{token:owner,body:pose});
  for (let i=0;i<6;i++) assert.equal((await publish()).status,200);
  assert.equal((await publish()).status,429);
  assert.equal((await dispatch(owner,command('room.createCampaign',{name:'Ana'}))).status,200);
});
