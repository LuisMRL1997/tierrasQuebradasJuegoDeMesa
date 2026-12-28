import test from 'node:test';
import assert from 'node:assert/strict';
import {readRoomEvents} from '../../js/multiplayer/room-event-stream.mjs';
import {createRoomClient, normalizeServerUrl} from '../../js/multiplayer/room-client.mjs';

const encode = value => new TextEncoder().encode(value);
const response = data => new Response(JSON.stringify(data), {status:200});
const snapshot = seq => ({id:'room-1',seq,status:'lobby',members:[{id:'m1'}]});
const accepted = (commandId,seq,extra={}) => ({commandId,accepted:true,seq,snapshot:snapshot(seq),...extra});
const eventually = async predicate => {
  for (let i=0;i<200;i++) {
    if (predicate()) return;
    await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.fail('No llegó el estado esperado');
};

test('SSE conserva UTF-8 y fragmentos, reúne data y omite heartbeats', async () => {
  const events=[];
  const bytes=encode(': ping\r\n\r\nevent: room.snapshot\r\ndata: {"name":\r\ndata: "Zahorí"}\r\n\r\nevent: room.unavailable\ndata: {"error":"NOT_MEMBER"}\n\n');
  const body=new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close();}});
  await readRoomEvents(body, event=>events.push(event));
  assert.deepEqual(events,[{type:'room.snapshot',data:{name:'Zahorí'}},{type:'room.unavailable',data:{error:'NOT_MEMBER'}}]);
});

test('la URL no admite credenciales, rutas, parámetros ni HTTP remoto desde HTTPS', ()=>{
  assert.equal(normalizeServerUrl(' http://127.0.0.1:8080/ '),'http://127.0.0.1:8080');
  assert.equal(normalizeServerUrl('https://api.example.test','https:'),'https://api.example.test');
  for(const url of ['ftp://localhost','https://user:pass@host','https://host/path','https://host/?x=1','https://host/#x']) assert.throws(()=>normalizeServerUrl(url));
  assert.throws(()=>normalizeServerUrl('http://10.0.0.1:8080','https:'));
});

test('una respuesta perdida conserva el sobre exacto; un ack antiguo no retrocede la sala', async t=>{
  let stream, requests=[], id=0, lost=true;
  const client=createRoomClient({
    baseUrl:'http://localhost:8080', makeId:()=>String(++id),
    fetch:async(url,options)=>{
      assert.equal(options.redirect,'error');
      if(url.endsWith('/guests')) return response({protocol:1,token:'secret'});
      assert.equal(options.headers.Authorization,'Bearer secret');
      if(url.endsWith('/events')) return new Response(new ReadableStream({
        start(c){stream=c;options.signal.addEventListener('abort',()=>c.close(),{once:true});}
      }),{headers:{'Content-Type':'text/event-stream'}});
      if(url.endsWith('/commands')){
        const msg=JSON.parse(options.body);requests.push(msg);
        if(msg.type==='room.create')return response(accepted(msg.commandId,1,{memberId:'m1',inviteCode:'code'}));
        if(lost){lost=false;throw new Error('red');}
        return response(accepted(msg.commandId,2));
      }
      return response({accepted:true,seq:3,snapshot:snapshot(3)});
    }
  });
  t.after(()=>client.dispose());
  await client.send('room.create',{name:'Ada'});
  await eventually(()=>!!stream);
  const event=seq=>stream.enqueue(encode('event: room.snapshot\ndata: '+JSON.stringify({accepted:true,seq,snapshot:snapshot(seq)})+'\n\n'));
  event(1);
  await eventually(()=>client.view().connection==='live');
  await assert.rejects(client.send('room.ready',{ready:true}));
  assert.equal(client.view().pending,true);
  event(3);
  await eventually(()=>client.view().snapshot.seq===3);
  await assert.rejects(client.send('room.ready',{ready:false}));
  await client.retry();
  assert.deepEqual(requests[1],requests[2]);
  assert.equal(requests[1].expectedSeq,1);
  assert.equal(client.view().snapshot.seq,3);
  assert.equal(client.view().pending,false);
  assert.equal(JSON.stringify(client.view()).includes('secret'),false);
});

test('un stream que termina se recupera con la misma identidad y una secuencia superior', async t=>{
  let openings=0, guestCalls=0, stream;
  const client=createRoomClient({baseUrl:'http://localhost:8080',makeId:()=> 'command',retryDelay:5,
    fetch:async(url,options)=>{
      if(url.endsWith('/guests')){guestCalls++;return response({protocol:1,token:'secret'});}
      if(url.endsWith('/commands'))return response(accepted('command',1,{memberId:'m1',inviteCode:'code'}));
      assert.equal(options.headers.Authorization,'Bearer secret');
      if(url.endsWith('/events')) {
        const seq=++openings;
        return new Response(new ReadableStream({start(c){
          stream=c;
          c.enqueue(encode('event: room.snapshot\ndata: '+JSON.stringify({accepted:true,seq,snapshot:snapshot(seq)})+'\n\n'));
          if(seq===1)c.close();
          else options.signal.addEventListener('abort',()=>c.close(),{once:true});
        }}),{headers:{'Content-Type':'text/event-stream'}});
      }
      return response({accepted:true,seq:openings,snapshot:snapshot(openings)});
    }});
  t.after(()=>client.dispose());
  await client.send('room.create',{name:'Ada'});
  await eventually(()=>client.view().snapshot.seq>=2 && client.view().connection==='live');
  assert.equal(guestCalls,1);
  stream.enqueue(encode('event: room.unavailable\ndata: {"error":"NOT_MEMBER"}\n\n'));
  await eventually(()=>client.view().connection==='unavailable');
  assert.equal(client.view().error,'NOT_MEMBER');
});

test('un rechazo STALE_SEQ recupera la sala, no reenvía ni aplica la intención', async t=>{
  let stream,id=0,commands=[];
  const client=createRoomClient({
    baseUrl:'http://localhost:8080',makeId:()=>String(++id),
    fetch:async(url,options)=>{
      if(url.endsWith('/guests'))return response({protocol:1,token:'secret'});
      if(url.endsWith('/events'))return new Response(new ReadableStream({
        start(c){stream=c;options.signal.addEventListener('abort',()=>c.close(),{once:true});}
      }),{headers:{'Content-Type':'text/event-stream'}});
      if(url.endsWith('/commands')){
        const msg=JSON.parse(options.body);commands.push(msg);
        if(msg.type==='room.create')return response(accepted(msg.commandId,1,{memberId:'m1'}));
        return response({commandId:msg.commandId,accepted:false,error:'STALE_SEQ',seq:3});
      }
      return response({accepted:true,seq:3,snapshot:snapshot(3)});
    }
  });
  t.after(()=>client.dispose());
  await client.send('room.create',{name:'Ada'});
  await eventually(()=>!!stream);
  stream.enqueue(encode('event: room.snapshot\ndata: '+JSON.stringify({accepted:true,seq:1,snapshot:snapshot(1)})+'\n\n'));
  await eventually(()=>client.view().connection==='live');
  const rejected=await client.send('room.ready',{ready:true});
  assert.equal(rejected.error,'STALE_SEQ');
  assert.equal(client.view().snapshot.seq,3);
  assert.equal(client.view().pending,false);
  assert.equal(commands.length,2);
  assert.equal(commands[1].expectedSeq,1);
});
