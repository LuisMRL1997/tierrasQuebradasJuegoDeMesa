import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRecoverableRoomService,restoreRecoverableRoomService} from '../../server/room-checkpoint.mjs';
import {createRoomService} from '../../js/multiplayer/room-service.mjs';
import {canonicalJson,createRecoverableGame,restoreRecoverableGame} from '../../server/game-checkpoint.mjs';
import {createPresetHero} from '../../js/ui/multiplayer-presets.mjs';

const rulesVersion='room-test-build';
const host='subject-A',guest='subject-B',third='subject-C',stranger='subject-D';
const wire=value=>JSON.parse(JSON.stringify(value));
function agree(a,b){assert.deepEqual(wire(a),wire(b));}
function accepted(result){assert.equal(result.accepted,true,JSON.stringify(result));return result;}
function denied(result,error){assert.equal(result.accepted,false);assert.equal(result.error,error);return result;}
function fixture(extra={}){
  let id=0,n=0,time=1000;
  const options={rulesVersion,makeId:kind=>kind+'-'+(++id),
    makeSeed:()=>13,now:()=>time,invitationTtlMs:500,...extra};
  const service=createRecoverableRoomService(options);
  const pack=(type,payload={},scope={})=>({protocol:1,commandId:'command-'+(++n),type,payload,...scope});
  const restore=record=>restoreRecoverableRoomService(wire(record??service.checkpoint()),options);
  const create=(s=service,subject=host)=>accepted(s.dispatch(subject,pack('room.create',{name:subject})));
  const join=(s,subject,code)=>accepted(s.dispatch(subject,pack('room.join',{name:subject,inviteCode:code})));
  const send=(s,subject,roomId,type,payload={},seq=s.snapshot(subject,roomId).seq)=>
    s.dispatch(subject,pack(type,payload,{roomId,expectedSeq:seq}));
  return {options,service,pack,restore,create,join,send,setTime:value=>time=value};
}
function battle(f){
  const created=f.create(),id=created.snapshot.id;
  const joined=f.join(f.service,guest,created.inviteCode);
  const joinedThird=f.join(f.service,third,created.inviteCode);
  for (const [subject,cls] of [[host,'barbaro'],[guest,'conjurador'],[third,'evocador']]){
    accepted(f.send(f.service,subject,id,'party.setHero',{hero:createPresetHero(cls,subject)}));
    accepted(f.send(f.service,subject,id,'room.ready',{ready:true}));
  }
  accepted(f.send(f.service,host,id,'room.start'));
  accepted(f.send(f.service,host,id,'game.startEncounter'));
  const subjectFor=actor=>{
    const room=f.service.snapshot(host,id).snapshot;
    return ({[created.memberId]:host,[joined.memberId]:guest,[joinedThird.memberId]:third})[room.assignments[actor]];
  };
  return {id,created,subjectFor};
}

test('reconstruye tres jugadores a mitad de combate y continúa los mismos turnos y azar',()=>{
  const f=fixture(),{id,subjectFor}=battle(f);
  for(let i=0;i<5;i++){
    const actorId=f.service.snapshot(host,id).snapshot.actorId;
    const subject=subjectFor(actorId);
    const target=f.service.legalTargets(subject,id,actorId,'move').targets[0];
    const command=target&&i%2===0?['game.action',{actorId,action:'move',target}]:['game.endTurn',{actorId}];
    accepted(f.send(f.service,subject,id,...command));
  }
  const recovered=f.restore();
  for(const subject of [host,guest,third])agree(recovered.snapshot(subject,id),f.service.snapshot(subject,id));
  denied(recovered.snapshot(stranger,id),'NOT_MEMBER');
  for(let i=0;i<12;i++){
    const room=f.service.snapshot(host,id).snapshot;
    if(room.game.phase!=='battle')break;
    const actorId=room.actorId,subject=subjectFor(actorId);
    const wrong=[host,guest,third].find(s=>s!==subject);
    denied(recovered.legalTargets(wrong,id,actorId,'move'),'NOT_YOUR_HERO');
    const targets=f.service.legalTargets(subject,id,actorId,'move');
    agree(recovered.legalTargets(subject,id,actorId,'move'),targets);
    const [target]=targets.targets;
    const cmd=target&&i%2===0?f.pack('game.action',{actorId,action:'move',target},{roomId:id,expectedSeq:room.seq}):
      f.pack('game.endTurn',{actorId},{roomId:id,expectedSeq:room.seq});
    agree(accepted(recovered.dispatch(subject,cmd)),accepted(f.service.dispatch(subject,cmd)));
    agree(recovered.checkpoint(),f.service.checkpoint());
  }
});

test('conserva recibos exactos de creación, unión, aceptación, rechazo y conflictos',()=>{
  const f=fixture();
  const c=f.pack('room.create',{name:'Host'});
  const created=accepted(f.service.dispatch(host,c)),id=created.snapshot.id;
  const j=f.pack('room.join',{name:'Guest',inviteCode:created.inviteCode});
  const joined=accepted(f.service.dispatch(guest,j));
  const ok=f.pack('party.setHero',{hero:createPresetHero('barbaro','Host')},{roomId:id,expectedSeq:2});
  const first=accepted(f.service.dispatch(host,ok));
  const stale=f.pack('room.ready',{ready:true},{roomId:id,expectedSeq:2});
  const rejection=denied(f.service.dispatch(host,stale),'STALE_SEQ');
  accepted(f.send(f.service,host,id,'room.ready',{ready:true}));
  const recovered=f.restore(),before=recovered.snapshot(host,id);
  agree(recovered.dispatch(host,c),created);
  agree(recovered.dispatch(guest,j),joined);
  agree(recovered.dispatch(host,ok),first);
  agree(recovered.dispatch(host,stale),rejection);
  denied(recovered.dispatch(guest,ok),'COMMAND_ID_CONFLICT');
  denied(recovered.dispatch(host,{...ok,payload:{hero:createPresetHero('barbaro','Other')}}),'COMMAND_ID_CONFLICT');
  agree(recovered.snapshot(host,id),before);
});

test('restaura lobby, fichas, asientos usados e invitaciones con caducidad absoluta',()=>{
  const f=fixture(),created=f.create(),id=created.snapshot.id;
  const joined=f.join(f.service,guest,created.inviteCode);
  accepted(f.send(f.service,host,id,'party.setHero',{hero:createPresetHero('barbaro','Host')}));
  accepted(f.send(f.service,host,id,'room.ready',{ready:true}));
  const leave=f.pack('room.leave',{}, {roomId:id,expectedSeq:4});
  const left=accepted(f.service.dispatch(guest,leave));
  const restored=f.restore();
  agree(restored.dispatch(guest,leave),left);
  denied(restored.snapshot(guest,id),'NOT_MEMBER');
  assert.equal(restored.snapshot(host,id).snapshot.members[0].ready,true);
  const rejoined=f.join(restored,guest,created.inviteCode);
  assert.notEqual(rejoined.memberId,joined.memberId);
  f.setTime(1500);
  denied(restored.dispatch(third,f.pack('room.join',{name:'Late',inviteCode:created.inviteCode})),'ROOM_UNAVAILABLE');
  const next=f.restore(restored.checkpoint());
  assert.equal(next.snapshot(host,id).snapshot.members.length,2);
  denied(next.dispatch(stranger,f.pack('room.join',{name:'Late',inviteCode:created.inviteCode})),'ROOM_UNAVAILABLE');
});

test('restaura salas cerradas por anfitrión, salida del anfitrión y salas independientes',()=>{
  const f=fixture({invitationTtlMs:Infinity});
  const a=f.create(),b=f.create(f.service,guest),c=f.create();
  const one=a.snapshot.id,two=b.snapshot.id,three=c.snapshot.id;
  const close=accepted(f.send(f.service,host,one,'room.close'));
  const leave=accepted(f.send(f.service,guest,two,'room.leave'));
  assert.equal(leave.snapshot.members.length,0);
  const recovered=f.restore();
  agree(recovered.snapshot(host,one).snapshot,close.snapshot);
  denied(recovered.snapshot(guest,two),'NOT_MEMBER');
  for(const item of [a,b])denied(recovered.dispatch(stranger,f.pack('room.join',{name:'Other',inviteCode:item.inviteCode})),'ROOM_UNAVAILABLE');
  f.setTime(Number.MAX_SAFE_INTEGER-100);
  accepted(f.join(recovered,third,c.inviteCode));
  assert.equal(recovered.snapshot(host,three).snapshot.members.length,2);
  agree(recovered.snapshot(host,one).snapshot,close.snapshot);
});

test('las capacidades incluyen recibos y salas previas; los registros privados no llegan al cliente',()=>{
  const f=fixture({maxRooms:1,maxReceipts:2});
  const a=accepted(f.service.dispatch(host,f.pack('room.create',{name:'Host'})));
  const rejected=f.pack('room.create',{name:'No'});
  denied(f.service.dispatch(guest,rejected),'ROOM_CAPACITY');
  const recovered=f.restore();
  denied(recovered.dispatch(guest,rejected),'ROOM_CAPACITY');
  denied(recovered.dispatch(third,f.pack('room.create',{name:'No'})),'SERVICE_CAPACITY');
  const read=recovered.snapshot(host,a.snapshot.id);
  for(const secret of ['subject-A','randomSeed','commands','fingerprint','stateHash','inviteCode','usedMemberIds','receipts']){
    assert.ok(!JSON.stringify(read).includes(secret),secret);
  }
  assert.throws(()=>restoreRecoverableRoomService(f.service.checkpoint(),{...f.options,maxReceipts:1}),/capacidad/i);
  assert.throws(()=>restoreRecoverableRoomService(f.service.checkpoint(),{...f.options,maxRooms:0}),/capacidad/i);
  assert.equal(typeof createRoomService().checkpoint,'undefined','API normal no exporta datos privados');
});

test('detecta corrupción, versión distinta y evita compartir referencias mutables',()=>{
  const f=fixture(),{id}=battle(f);
  const copy=f.service.checkpoint();
  copy.state.rooms[0].room.members[0].subject='other';
  assert.throws(()=>f.restore(copy),/integridad/i);
  assert.throws(()=>restoreRecoverableRoomService(f.service.checkpoint(),{...f.options,rulesVersion:'other'}),/versión/i);
  const reordered=JSON.parse(JSON.stringify(f.service.checkpoint(),(_k,v)=>
    v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).reverse()):v));
  const recovered=f.restore(reordered);
  agree(recovered.snapshot(host,id),f.service.snapshot(host,id));
  const exposed=recovered.checkpoint();
  exposed.state.rooms[0].room.members[0].subject='other';
  agree(recovered.snapshot(host,id),f.service.snapshot(host,id));
});

test('una sala fallida conserva su última partida confirmada y no vuelve a admitir acciones',()=>{
  let failed=false,id=0,n=0;
  const createSession=({randomSeed})=>{
    const game=createRecoverableGame({rulesVersion,randomSeed});
    return {...game,dispatch(command){
      const result=game.dispatch(command);
      return failed?{ok:false,code:'SESSION_FAILED',revision:result.revision}:result;
    }};
  };
  const restoreSession=record=>restoreRecoverableGame(record,{rulesVersion});
  const options={makeId:kind=>kind+'-'+(++id),makeSeed:()=>13,createSession,restoreSession};
  const service=createRoomService(options);
  const send=(type,payload={},scope={})=>service.dispatch(host,{protocol:1,commandId:'f-'+(++n),type,payload,...scope});
  const created=accepted(send('room.create',{name:'Host'})),roomId=created.snapshot.id;
  const scoped=(type,payload={})=>send(type,payload,{roomId,expectedSeq:service.snapshot(host,roomId).seq});
  accepted(scoped('party.setHero',{hero:createPresetHero('barbaro','Host')}));
  accepted(scoped('room.ready',{ready:true}));
  accepted(scoped('room.start'));
  accepted(scoped('game.startEncounter'));
  const before=service.snapshot(host,roomId).snapshot;
  failed=true;
  denied(scoped('game.endTurn',{actorId:before.actorId}),'ROOM_FAILED');
  const restored=createRoomService({...options,record:wire(service.checkpoint())});
  const after=restored.snapshot(host,roomId).snapshot;
  assert.equal(after.status,'failed');
  assert.equal(after.gameRevision,before.gameRevision);
  agree(after.game,before.game);
  const cmd={protocol:1,commandId:'f-new',type:'game.endTurn',payload:{actorId:before.actorId},roomId,expectedSeq:after.seq};
  denied(restored.dispatch(host,cmd),'ROOM_FAILED');
  const close=accepted(restored.dispatch(host,{...cmd,commandId:'f-close',type:'room.close',payload:{}}));
  assert.equal(close.snapshot.status,'closed');
  agree(createRoomService({...options,record:wire(restored.checkpoint())}).snapshot(host,roomId),restored.snapshot(host,roomId));
});

test('una instancia Node nueva restaura el servicio desde JSON sin compartir memoria',()=>{
  const f=fixture(),{id,subjectFor}=battle(f);
  const room=f.service.snapshot(host,id).snapshot;
  const command=f.pack('game.endTurn',{actorId:room.actorId},{roomId:id,expectedSeq:room.seq});
  const subject=subjectFor(room.actorId);
  const moduleUrl=new URL('../../server/room-checkpoint.mjs',import.meta.url).href;
  const child=spawnSync(process.execPath,['--input-type=module','-e',`
    import {readFileSync} from 'node:fs';
    import {restoreRecoverableRoomService} from ${JSON.stringify(moduleUrl)};
    const {checkpoint,rulesVersion,subject,command}=JSON.parse(readFileSync(0,'utf8'));
    const service=restoreRecoverableRoomService(checkpoint,{rulesVersion,now:()=>1000});
    const result=service.dispatch(subject,command);
    process.stdout.write(JSON.stringify({result,checkpoint:service.checkpoint()}));
  `],{input:JSON.stringify({checkpoint:f.service.checkpoint(),rulesVersion,subject,command}),
    encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  assert.equal(child.status,0,child.stderr||String(child.error??''));
  const result=accepted(f.service.dispatch(subject,command));
  agree(JSON.parse(child.stdout),{result,checkpoint:f.service.checkpoint()});
});


test('rechaza registros incoherentes aun cuando el hash vuelva a calcularse en el almacén',()=>{
  const f=fixture(),{id}=battle(f);
  const changes=[
    state=>state.rooms.push(state.rooms[0]),
    state=>state.rooms[0].room.ownerMemberId='missing-owner',
    state=>state.rooms[0].room.members[0].hero.name='Incorrect',
    state=>state.rooms[0].room.assignments[0][1]='missing-member',
    state=>state.rooms[0].room.gameRevision++,
    state=>state.rooms[0].receipts[0][1].response.seq=9999,
    state=>state.invitations[0][1].roomId='missing-room',
    state=>state.entryReceipts[0][1][0][1].subject='different-subject'
  ];
  for (const change of changes) {
    const {stateHash,...envelope}=f.service.checkpoint();
    change(envelope.state);
    const hash=createHash('sha256').update(canonicalJson(envelope)).digest('hex');
    assert.throws(()=>f.restore({...envelope,stateHash:hash}),/registro privado/i);
  }
  assert.equal(f.service.snapshot(host,id).snapshot.status,'active');
});

test('la recuperación conserva el límite del historial de motor sin aceptar una revisión extra',()=>{
  const f=fixture({maxCommands:3}),{id,subjectFor}=battle(f);
  const current=f.service.snapshot(host,id).snapshot;
  accepted(f.send(f.service,subjectFor(current.actorId),id,'game.endTurn',{actorId:current.actorId}));
  const restored=f.restore(),before=restored.snapshot(host,id);
  denied(f.send(restored,subjectFor(before.snapshot.actorId),id,'game.endTurn',{
    actorId:before.snapshot.actorId
  }),'CHECKPOINT_CAPACITY');
  agree(restored.snapshot(host,id),before);
  assert.throws(()=>restoreRecoverableRoomService(f.service.checkpoint(),{...f.options,maxCommands:2}),/historial/i);
});
