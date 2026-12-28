import assert from 'node:assert/strict';
import {createMultiplayerServer} from '../../server/multiplayer-server.mjs';
import {createRoomClient} from '../../js/multiplayer/room-client.mjs';
import {createPresetHero} from '../../js/ui/multiplayer-presets.mjs';

export const auditClassActions = Object.freeze({
  barbaro:['charge','hit'],
  aruspice:['heal','hit'],
  conjurador:['fireball','hit'],
  evocador:['evshock','hit']
});

const distance = (left,right) =>
  Math.max(Math.abs(left.x-right.x),Math.abs(left.y-right.y));

export async function waitFor(predicate,label='estado no alcanzado') {
  for (let attempt=0;attempt<1500;attempt++) {
    if (predicate()) return;
    await new Promise(resolve=>setTimeout(resolve,4));
  }
  assert.fail(label);
}

export function allAtSeq(clients,seq) {
  return clients.every(client=>client.view().snapshot?.seq===seq);
}

export function assertClientsAgree(clients) {
  const reference=JSON.stringify(clients[0].view().snapshot);
  for (const [index,client] of clients.entries()) {
    assert.equal(JSON.stringify(client.view().snapshot),reference,`el cliente ${index} difiere`);
  }
}

export async function synchronizedSend(clients,sender,type,payload={}) {
  const result=await sender.send(type,payload);
  assert.ok(result.accepted,`${type}: ${result.error}`);
  await waitFor(()=>allAtSeq(clients,result.seq),
    `clientes sin sincronizar tras ${type} (secuencia ${result.seq})`);
  assertClientsAgree(clients);
  return result;
}

export async function createBattleRoom(t,{seed=7,classes,names,clientOptions={}}={}) {
  assert.ok(Array.isArray(classes) && classes.length>=2 && classes.length<=4,
    'la auditoría necesita entre 2 y 4 clases');
  const app=createMultiplayerServer({roomOptions:{makeSeed:()=>seed}});
  const address=await app.listen({port:0});
  const baseUrl='http://127.0.0.1:'+address.port;
  const clients=classes.map((_,index)=>createRoomClient({
    baseUrl,
    ...(typeof clientOptions==='function'?clientOptions(index):clientOptions)
  }));
  let closed=false;
  async function close() {
    if (closed) return;
    closed=true;
    for (const client of clients) client.dispose();
    await app.close();
  }
  t.after(close);
  const created=await clients[0].send('room.create',{name:names?.[0]??'Jugador 1'});
  assert.ok(created.accepted,created.error);
  await waitFor(()=>clients[0].view().connection==='live','el anfitrión no abrió el stream');
  for (let index=1;index<clients.length;index++) {
    const joined=await clients[index].send('room.join',{
      name:names?.[index]??'Jugador '+(index+1),inviteCode:created.inviteCode
    });
    assert.ok(joined.accepted,`unión ${index+1}: ${joined.error}`);
    await waitFor(()=>clients[index].view().connection==='live',`el jugador ${index+1} no abrió el stream`);
  }
  await waitFor(()=>allAtSeq(clients,clients.length+1),'el lobby no llegó a su revisión esperada');
  assertClientsAgree(clients);
  for (let index=0;index<clients.length;index++) {
    await synchronizedSend(clients,clients[index],'party.setHero',{
      hero:createPresetHero(classes[index],names?.[index]??'Héroe '+(index+1))
    });
    await synchronizedSend(clients,clients[index],'room.ready',{ready:true});
  }
  await synchronizedSend(clients,clients[0],'room.start');
  const encounter=await synchronizedSend(clients,clients[0],'game.startEncounter');
  assert.equal(encounter.snapshot.game.phase,'battle');
  assert.equal(encounter.snapshot.game.party.length,classes.length);
  return {
    app,baseUrl,clients,inviteCode:created.inviteCode,roomId:created.snapshot.id,
    memberId:created.memberId,close,
    sync:(sender,type,payload)=>synchronizedSend(clients,sender,type,payload)
  };
}

async function chooseAction(owner,actorId,hero,enemies) {
  if (!hero || hero.hp<=0 || !enemies.length) return null;
  const actions=auditClassActions[hero.cls]??['hit'];
  for (const action of actions) {
    const query=await owner.targets(actorId,action);
    if (!query.accepted || !query.targets.length) continue;
    const sorted=[...query.targets].sort((left,right)=>{
      const leftEnemy=enemies.find(enemy=>enemy.x===left.x && enemy.y===left.y);
      const rightEnemy=enemies.find(enemy=>enemy.x===right.x && enemy.y===right.y);
      return (leftEnemy?.hp??999)-(rightEnemy?.hp??999) || left.y-right.y || left.x-right.x;
    });
    return {action,target:sorted[0]};
  }
  const query=await owner.targets(actorId,'move');
  const current=Math.min(...enemies.map(enemy=>distance(hero,enemy)));
  const moves=(query.accepted?query.targets:[])
    .map(target=>({target,distance:Math.min(...enemies.map(enemy=>distance(target,enemy)))}))
    .filter(option=>option.distance<current)
    .sort((left,right)=>left.distance-right.distance || left.target.y-right.target.y || left.target.x-right.target.x);
  if (moves.length) return {action:'move',target:moves[0].target};
  return null;
}

export async function playBattle(clients,sync,{maxSteps=300,onStep}={}) {
  const acted=new Set();
  let steps=0, turns=0, moves=0, attacks=0, healthEvents=0, downEvents=0;
  let previous=structuredClone(clients[0].view().snapshot.game);
  while (steps<maxSteps) {
    const snapshot=clients[0].view().snapshot;
    if (snapshot.game.phase!=='battle') break;
    const actorId=snapshot.actorId;
    const ownerIndex=snapshot.members.findIndex(member=>member.id===snapshot.assignments[actorId]);
    assert.ok(ownerIndex>=0,`actor ${actorId} sin propietario`);
    acted.add(ownerIndex);
    const owner=clients[ownerIndex];
    const hero=snapshot.game.party.find(unit=>unit.id===actorId);
    const enemies=snapshot.game.enemies.filter(unit=>unit.hp>0);
    let type='game.endTurn', payload={actorId}, action='endTurn';
    const chosen=await chooseAction(owner,actorId,hero,enemies);
    if (chosen) {
      type='game.action';
      action=chosen.action;
      payload={actorId,action,target:chosen.target};
    }
    const result=await sync(owner,type,payload);
    const next=result.snapshot.game;
    for (let index=0;index<next.party.length;index++) {
      if (next.party[index].hp!==previous.party[index].hp) healthEvents++;
    }
    for (let index=0;index<next.enemies.length;index++) {
      if (next.enemies[index].hp!==previous.enemies[index].hp) healthEvents++;
    }
    const beforeDown=[...previous.party,...previous.enemies].filter(unit=>unit.hp<=0).length;
    const afterDown=[...next.party,...next.enemies].filter(unit=>unit.hp<=0).length;
    if (afterDown>beforeDown) downEvents++;
    if (action==='endTurn') turns++;
    else if (action==='move') moves++;
    else attacks++;
    steps++;
    onStep?.({result,ownerIndex,action});
    previous=structuredClone(next);
  }
  return {
    steps, turns, moves, attacks, healthEvents, downEvents,
    actedMembers:acted.size, phase:clients[0].view().snapshot.game.phase
  };
}

export function startBackend(t,{seed=7,seeds=null,roomOptions={}}={}) {
  let current=0;
  const makeSeed=seeds ? ()=>seeds[current++] : ()=>seed;
  const app=createMultiplayerServer({roomOptions:{...roomOptions,makeSeed}});
  return app.listen({port:0}).then(address=>{
    const baseUrl='http://127.0.0.1:'+address.port;
    return {app,baseUrl};
  });
}
