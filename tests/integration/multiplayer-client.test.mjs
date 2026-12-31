import test from 'node:test';
import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {createRoomClient} from '../../js/multiplayer/room-client.mjs';
import {hostSession,leaveFinishedRoom} from '../../js/multiplayer/host-session.mjs';
import {createPresetHero, heroPresets} from '../../js/ui/multiplayer-presets.mjs';
import {createCommandSession} from '../../js/engine/command-session.mjs';
import {SESSION_KEY} from '../../js/multiplayer/room-session.mjs';
import {createCampaignGame} from '../../server/campaign-game.mjs';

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

// Almacén y página mínimos para cargar multiplayer-page.mjs sin navegador.
function memoryStorage() {
  const values=new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key)};
}
function element() {
  const values={dataset:{},value:'',textContent:'',children:[]};
  const node=new Proxy(()=>node,{
    get:(_,key)=>key in values?values[key]:key===Symbol.toPrimitive?()=>'':key==='then'?undefined:node,
    set:(_,key,value)=>{values[key]=value;return true;}
  });
  return node;
}

test('tras la derrota, ni ?campana=nueva ni una campaña nueva cierran la sala', {timeout:20000}, async t=>{
  // Campaña que termina derrotada en cuanto empieza.
  const createSession=({randomSeed})=>{
    const game=createCampaignGame({rulesVersion:'r',randomSeed});
    return {...game,dispatch:command=>{
      const result=game.dispatch(command);
      return result.ok?{...result,snapshot:{...result.snapshot,phase:'lost'}}:result;
    }};
  };
  const app=createMultiplayerServer({roomOptions:{makeSeed:()=>7,createSession}});
  const address=await app.listen({port:0});
  const baseUrl='http://127.0.0.1:'+address.port;
  const tab=memoryStorage(), device=memoryStorage(), records=new Map();
  const open=sessionStore=>createRoomClient({baseUrl,sessionStore});
  const host=open({save:record=>tab.setItem(SESSION_KEY,JSON.stringify(record))});
  const guest=open({save:record=>records.set('guest',structuredClone(record))});
  const later=[];
  t.after(async()=>{[host,guest,...later].forEach(client=>client.dispose());await app.close();});
  const created=await send(host,'room.createCampaign',{name:'Luis'});
  await wait(()=>host.view().connection==='live');
  await send(guest,'room.join',{name:'John',inviteCode:created.inviteCode});
  await wait(()=>guest.view().connection==='live');
  for(const [client,cls] of [[host,'barbaro'],[guest,'conjurador']]) {
    await wait(()=>host.view().snapshot.seq===guest.view().snapshot.seq);
    await send(client,'party.setHero',{hero:createPresetHero(cls,cls)});
    await wait(()=>host.view().snapshot.seq===guest.view().snapshot.seq);
    await send(client,'room.ready',{ready:true});
  }
  await wait(()=>host.view().snapshot.seq===guest.view().snapshot.seq);
  await send(host,'room.start');
  await wait(()=>guest.view().snapshot.game?.phase==='lost');
  const seq=host.view().snapshot.seq;
  host.dispose();

  const posts=[], request=globalThis.fetch, nodes=new Map();
  globalThis.fetch=(url,options)=>{if(options?.method==='POST')posts.push(String(options.body));return request(url,options);};
  const document={getElementById:id=>nodes.get(id)??nodes.set(id,element()).get(id),
    createElement:element,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},
    body:element(),head:element(),documentElement:element(),hidden:false};
  const location={search:'?campana=nueva',pathname:'/multiplayer.html',protocol:'http:',hostname:'127.0.0.1'};
  const listeners=new Map();
  const window={document,location,sessionStorage:tab,localStorage:device,
    addEventListener:(type,listener)=>listeners.set(type,listener)};
  window.MutationObserver=class{observe(){}};
  document.defaultView=window;
  const globals={window,document,location,history:{replaceState(){}},
    MutationObserver:window.MutationObserver};
  // Cada archivo de pruebas tiene su proceso: los globales se quedan definidos hasta el final.
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true});
  await import('../../js/ui/multiplayer-page.mjs');
  await wait(()=>document.getElementById('connection').textContent==='Sincronizado');
  globalThis.fetch=request;
  listeners.get('pagehide')();
  assert.ok(!posts.some(body=>body.includes('room.close')),posts.join());
  assert.ok(tab.getItem(SESSION_KEY),'the URL does not drop the seat either');

  leaveFinishedRoom(tab,device,{roomId:JSON.parse(tab.getItem(SESSION_KEY)).roomId,owner:true,protocol:'http:'});
  const next=open({save(){}});
  later.push(next);
  await next.resume(hostSession(tab,baseUrl));
  assert.ok((await next.send('room.createCampaign',{name:'Luis'})).accepted);

  const returning=open({save(){}});
  later.push(returning);
  await returning.resume(records.get('guest'));
  await wait(()=>returning.view().connection==='live');
  const snapshot=returning.view().snapshot;
  assert.equal(snapshot.status,'active');
  assert.equal(snapshot.seq,seq);
  assert.equal(snapshot.game.phase,'lost');
  assert.equal(snapshot.game.party.length,2);
});
