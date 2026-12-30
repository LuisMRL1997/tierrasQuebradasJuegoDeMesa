import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyDeployment} from '../../scripts/multiplayer/verify-deployment.mjs';

const base='https://test.onrender.com',front='https://game.example',key='A'.repeat(43),token='B'.repeat(43);
const json=(value,status=200,headers={})=>new Response(JSON.stringify(value),{status,headers});
function fixture(){
  const calls=[],reports=[];
  const request=async(url,options)=>{
    calls.push({url,options});
    const {pathname,protocol}=new URL(url);
    const origin=options.headers?.Origin;
    if(protocol==='http:') return new Response(null,{status:308,headers:{Location:base+'/health/live'}});
    if(origin==='https://tq-forbidden.invalid') return json({error:'ORIGIN_FORBIDDEN'},403);
    if(pathname.startsWith('/health')) return json({ok:true,protocol:1},200,{
      'Access-Control-Allow-Origin':front,'Strict-Transport-Security':'max-age=31536000'});
    if(options.method==='OPTIONS') return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':front}});
    if(pathname==='/api/v1/rooms/deployment-smoke') return json({error:'UNAUTHORIZED'},401);
    if(pathname==='/api/v1/guests') return options.body==='{}'?json({error:'ACCESS_DENIED'},403):
      json({token},201);
    if(pathname==='/api/v1/commands'){
      const command=JSON.parse(options.body);
      return json(command.type==='room.create'?{accepted:true,seq:1,snapshot:{id:'room',seq:1}}:{accepted:true});
    }
    if(pathname==='/api/v1/rooms/room/events') return new Response('event: room.snapshot\ndata: {"snapshot":{"id":"room","seq":1}}\n\n',{
      headers:{'Content-Type':'text/event-stream; charset=utf-8'}});
    throw new Error('unexpected path');
  };
  return {calls,reports,request,report:value=>reports.push(value)};
}

test('smoke por defecto no usa credenciales ni crea partidas',async()=>{
  const f=fixture();
  await verifyDeployment({serverOrigin:base,frontendOrigin:front,...f});
  assert.equal(f.calls.filter(call=>call.options.method==='POST').length,1);
  assert.equal(JSON.stringify(f.calls).includes(key),false);
  assert.equal(JSON.stringify(f.calls).includes(token),false);
  assert.equal(f.reports.length,2);
});

test('smoke SSE explícito solo manda la clave por HTTPS y cierra su sala',async()=>{
  const f=fixture();
  await verifyDeployment({serverOrigin:base,frontendOrigin:front,sse:true,accessKey:key,...f});
  const http=f.calls.find(call=>call.url.startsWith('http:'));
  assert.doesNotMatch(JSON.stringify(http),new RegExp(key+'|'+token));
  const created=f.calls.find(call=>call.options.body?.includes('room.create'));
  const closed=f.calls.find(call=>call.options.body?.includes('room.close'));
  assert.ok(created&&closed);
  assert.equal(JSON.parse(closed.options.body).roomId,'room');
  assert.equal(JSON.stringify(f.reports).includes(key),false);
  assert.equal(JSON.stringify(f.reports).includes(token),false);
});

test('smoke rechaza hosts arbitrarios y SSE sin clave antes de cualquier HTTP',async()=>{
  const f=fixture();
  await assert.rejects(verifyDeployment({serverOrigin:'https://example.com',frontendOrigin:front,...f}));
  await assert.rejects(verifyDeployment({serverOrigin:base,frontendOrigin:front,sse:true,...f}));
  assert.equal(f.calls.length,0);
});

test('smoke no confunde una redirección relativa sobre HTTP con HTTPS',async()=>{
  const f=fixture(),original=f.request;
  f.request=async(url,options)=>url.startsWith('http:')?
    new Response(null,{status:308,headers:{Location:'/health/live'}}):original(url,options);
  await assert.rejects(verifyDeployment({serverOrigin:base,frontendOrigin:front,...f}),/redirección HTTPS/);
});

test('smoke acepta el dominio Railway exacto sin enviar credenciales por HTTP',async()=>{
  const railway='https://test.up.railway.app';
  const f=fixture(),original=f.request;
  f.request=async(url,options)=>{
    if(url.startsWith('http:')) return new Response(null,{status:301,headers:{Location:railway+'/health/live'}});
    return original(url,options);
  };
  await verifyDeployment({serverOrigin:railway,frontendOrigin:front,...f});
  for (const bad of ['https://test.up.railway.app.evil.example','https://railway.app',
    'https://test.up.railway.app:444']) {
    await assert.rejects(verifyDeployment({serverOrigin:bad,frontendOrigin:front,...f}));
  }
});
