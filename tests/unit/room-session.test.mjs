import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRoomSession,readRoomSession,SESSION_KEY} from '../../js/multiplayer/room-session.mjs';
import {createRoomClient} from '../../js/multiplayer/room-client.mjs';

const record={version:1,baseUrl:'https://example.test',token:'A'.repeat(43),expiresAt:2000,
  roomId:'room',memberId:'member',inviteCode:null,pending:null};
const pending={protocol:1,commandId:'leave',type:'room.leave',roomId:'room',expectedSeq:4,payload:{}};
test('sesión acotada, ligada a origen, sin snapshot ni comandos de otra sala',()=>{
  assert.deepEqual(validateRoomSession({...record,snapshot:{secret:true}}),record);
  assert.throws(()=>validateRoomSession({...record,baseUrl:'http://example.test'},'https:'));
  assert.throws(()=>validateRoomSession({...record,baseUrl:'https://example.test/path'}));
  assert.throws(()=>validateRoomSession({...record,token:'bad'}));
  assert.throws(()=>validateRoomSession({...record,pending:{...pending,roomId:'other'}}));
  assert.deepEqual(validateRoomSession({...record,pending}).pending,pending);
  assert.equal(readRoomSession({getItem:()=>'{broken'},SESSION_KEY),null);
  assert.equal(readRoomSession({getItem:()=>{throw new Error('blocked');}},SESSION_KEY),null);
});

test('una credencial expirada o de otro origen no genera un nuevo invitado ni hace peticiones',async t=>{
  let calls=0;
  const client=createRoomClient({baseUrl:record.baseUrl,now:()=>2000,fetch:async()=>{calls++;}});
  t.after(()=>client.dispose());
  await assert.rejects(client.resume({...record,baseUrl:'https://other.test'}));
  await client.resume(record);
  assert.equal(client.view().connection,'unavailable');
  assert.equal(client.view().error,'TOKEN_EXPIRED');
  await assert.rejects(client.send('room.create',{name:'Ada'}));
  assert.equal(calls,0);
});

test('salida confirmada con ACK perdido se recupera sin consultar una sala abandonada',async t=>{
  let saved, calls=[];
  const client=createRoomClient({baseUrl:record.baseUrl,now:()=>1000,
    sessionStore:{save:value=>{saved=value;}},
    fetch:async(url,opt)=>{
      calls.push(url);assert.equal(opt.headers.Authorization,'Bearer '+record.token);
      assert.deepEqual(JSON.parse(opt.body),pending);
      return Response.json({accepted:true,commandId:'leave',seq:5,
        snapshot:{id:'room',seq:5,status:'lobby',members:[]}});
    }});
  t.after(()=>client.dispose());
  await client.resume({...record,pending});
  assert.equal(calls.length,0);
  await client.retry();
  assert.equal(calls.length,1);
  assert.equal(client.view().hasRoom,false);
  assert.equal(saved.pending,null);
  assert.equal(saved.roomId,null);
});

test('no se envía un comando si falla su guardado previo',async t=>{
  let calls=0;
  const client=createRoomClient({baseUrl:record.baseUrl,now:()=>1000,
    sessionStore:{save:()=>{throw new Error('quota');}},
    fetch:async()=>{calls++;return Response.json({protocol:1,token:record.token,expiresAt:2000});}});
  t.after(()=>client.dispose());
  await assert.rejects(client.send('room.create',{name:'Ada'}),/SESSION_STORAGE_FAILED/);
  assert.equal(calls,1);
  assert.equal(client.view().pending,true);
  assert.equal(client.view().saved,false);
  await assert.rejects(client.retry(),/SESSION_STORAGE_FAILED/);
  assert.equal(calls,1);
});

test('reintenta la lectura inicial tras un fallo de transporte y no reemite comandos ni invitados',async t=>{
  let reads=0, requests=[];
  const data={accepted:true,seq:4,snapshot:{id:'room',seq:4,status:'lobby',members:[{id:'member'}]}};
  const client=createRoomClient({baseUrl:record.baseUrl,now:()=>1000,retryDelay:5,
    fetch:async(url,opt)=>{
      requests.push(url);
      assert.equal(opt.headers.Authorization,'Bearer '+record.token);
      if(url.endsWith('/events')){
        const body=new ReadableStream({start(controller){
          controller.enqueue(new TextEncoder().encode('event: room.snapshot\ndata: '+JSON.stringify(data)+'\n\n'));
          opt.signal.addEventListener('abort',()=>controller.close(),{once:true});
        }});
        return new Response(body,{headers:{'Content-Type':'text/event-stream'}});
      }
      assert.equal(opt.method,'GET');
      if(++reads===1)throw new TypeError('fetch failed');
      return Response.json(data);
    }});
  t.after(()=>client.dispose());
  await client.resume(record);
  assert.equal(client.view().connection,'reconnecting');
  const until=Date.now()+2000;
  while(client.view().connection!=='live' && Date.now()<until)await new Promise(r=>setTimeout(r,5));
  assert.equal(client.view().connection,'live');
  assert.equal(client.view().snapshot.seq,4);
  assert.equal(client.view().memberId,record.memberId);
  assert.equal(reads,2);
  assert.deepEqual(requests,[record.baseUrl+'/api/v1/rooms/room',
    record.baseUrl+'/api/v1/rooms/room',record.baseUrl+'/api/v1/rooms/room/events']);
});

test('la recuperación inicial no reintenta una credencial revocada',async t=>{
  let calls=0;
  const client=createRoomClient({baseUrl:record.baseUrl,now:()=>1000,retryDelay:5,
    fetch:async()=>{calls++;return Response.json({accepted:false,error:'UNAUTHORIZED'},{status:401});}});
  t.after(()=>client.dispose());
  await client.resume(record);
  await new Promise(r=>setTimeout(r,30));
  assert.equal(client.view().connection,'unavailable');
  assert.equal(calls,1);
});

test('la clave privada se envía solo al emitir el invitado y nunca al guardado',async t=>{
  const key='K'.repeat(43),calls=[];
  let saved;
  const client=createRoomClient({baseUrl:record.baseUrl,now:()=>1000,
    getAccessKey:()=>key,makeId:()=> 'command',sessionStore:{save:value=>{saved=value;}},
    fetch:async(url,opt)=>{
      calls.push({url,opt});
      if(url.endsWith('/guests'))return Response.json({protocol:1,token:record.token,expiresAt:2000});
      if(url.endsWith('/commands'))return Response.json({accepted:true,commandId:'command',seq:1,
        memberId:'member',snapshot:{id:'room',seq:1,status:'closed',members:[{id:'member'}]}});
      throw Error('unexpected fetch');
    }});
  t.after(()=>client.dispose());
  await client.send('room.create',{name:'Ada'});
  assert.deepEqual(JSON.parse(calls[0].opt.body),{accessKey:key});
  assert.equal(JSON.stringify(calls[1].opt).includes(key),false);
  assert.equal(JSON.stringify(saved).includes(key),false);
  assert.equal(JSON.stringify(client.view()).includes(key),false);
});

test('la clave privada nunca viaja a HTTP remoto y se puede corregir una entrada denegada',async t=>{
  const key='K'.repeat(43);
  let calls=0;
  const remote=createRoomClient({baseUrl:'http://192.168.1.2:8080',getAccessKey:()=>key,
    fetch:async()=>{calls++;}});
  t.after(()=>remote.dispose());
  await assert.rejects(remote.send('room.create',{name:'Ada'}),/HTTPS_REQUIRED/);
  assert.equal(calls,0);
  const local=createRoomClient({baseUrl:record.baseUrl,getAccessKey:()=>key,
    fetch:async()=>{calls++;return Response.json({accepted:false,error:'ACCESS_DENIED'},{status:403});}});
  t.after(()=>local.dispose());
  await assert.rejects(local.send('room.create',{name:'Ada'}),/ACCESS_DENIED/);
  assert.equal(local.view().connection,'idle');
  assert.equal(local.view().pending,false);
  await assert.rejects(local.send('room.create',{name:'Ada'}),/ACCESS_DENIED/);
  assert.equal(calls,2);
});
