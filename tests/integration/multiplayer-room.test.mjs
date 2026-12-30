import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomService} from '../../js/multiplayer/room-service.mjs';
import {createCommandSession} from '../../js/engine/command-session.mjs';

const host = 'auth:host', guest = 'auth:guest', stranger = 'auth:other';
const hero = (name = 'Ada', extra = {}) => ({
  name,cls:'barbaro',portrait:1,weapon:0,attrs:[5,0,0,0,0,0,0,0,0,0],
  learned:{charge:1},talents:['baIra'],...extra
});

function fixture(options = {}) {
  let id = 0, command = 0;
  const service = createRoomService({
    makeId:kind=>kind+'-'+(++id),
    makeSeed:()=>13,
    ...options
  });
  const pack = (type,payload={},scope={}) => ({
    protocol:1,commandId:'c-'+(++command),type,payload,...scope
  });
  const create = (subject=host,name='Luis') => service.dispatch(subject,pack('room.create',{name}));
  const join = (subject,inviteCode,name='John') => service.dispatch(subject,pack('room.join',{inviteCode,name}));
  const send = (subject,roomId,type,payload={},seq=service.snapshot(subject,roomId).seq) =>
    service.dispatch(subject,pack(type,payload,{roomId,expectedSeq:seq}));
  return {service,pack,create,join,send};
}

function accepted(result) {
  assert.equal(result.accepted,true,JSON.stringify(result));
  assert.equal(result.seq,result.snapshot.seq);
  return result.snapshot;
}
function denied(result,error) {
  assert.equal(result.accepted,false,JSON.stringify(result));
  assert.equal(result.error,error);
  return result;
}
function lobby(f = fixture()) {
  const created=f.create(), room=accepted(created);
  const joined=f.join(guest,created.inviteCode);
  accepted(joined);
  return {...f, roomId:room.id, inviteCode:created.inviteCode, hostId:created.memberId, guestId:joined.memberId};
}
function ready(f) {
  for(const [subject,name] of [[host,'Ada'],[guest,'John']]){
    accepted(f.send(subject,f.roomId,'party.setHero',{hero:hero(name)}));
    accepted(f.send(subject,f.roomId,'room.ready',{ready:true}));
  }
}
function launched(f = lobby()) {
  ready(f);
  accepted(f.send(host,f.roomId,'room.start'));
  return f;
}
function battle(f = launched()) {
  accepted(f.send(host,f.roomId,'game.startEncounter'));
  return f;
}

test('crear y unirse mantiene identidades privadas, código de invitación y máximo de cuatro miembros', () => {
  const f=lobby();
  let room=f.service.snapshot(host,f.roomId).snapshot;
  assert.equal(room.status,'lobby');
  assert.equal(room.seq,2);
  assert.equal(room.ownerMemberId,f.hostId);
  assert.deepEqual(room.members.map(m=>m.id),[f.hostId,f.guestId]);
  assert.equal(room.game,null);
  assert.deepEqual(room.assignments,{});
  assert.equal(JSON.stringify(room).includes(host),false);
  assert.equal(JSON.stringify(room).includes(guest),false);
  assert.equal(JSON.stringify(room).includes(f.inviteCode),false);
  denied(f.join(guest,f.inviteCode),'ALREADY_MEMBER');
  denied(f.join(stranger,'wrong'),'ROOM_UNAVAILABLE');
  accepted(f.join(stranger,f.inviteCode,'Ana'));
  accepted(f.join('auth:fourth',f.inviteCode,'Pablo'));
  denied(f.join('auth:fifth',f.inviteCode),'ROOM_FULL');
  room=f.service.snapshot(guest,f.roomId).snapshot;
  assert.equal(room.members.length,4);
  assert.equal(room.seq,4);
});

test('un usuario ajeno no consulta ni muta una sala y no puede suplantar otro asiento', () => {
  const f=lobby();
  const before=f.service.snapshot(host,f.roomId);
  denied(f.service.snapshot(stranger,f.roomId),'NOT_MEMBER');
  denied(f.send(stranger,f.roomId,'room.start',{},before.seq),'NOT_MEMBER');
  denied(f.send(guest,f.roomId,'party.setHero',{hero:hero(),memberId:f.hostId},before.seq),'INVALID_COMMAND');
  denied(f.send(guest,f.roomId,'party.setHero',{hero:hero('Bad',{id:'p0'})}),'INVALID_CHARACTER');
  assert.deepEqual(f.service.snapshot(host,f.roomId),before);
});

test('cada miembro elige una sola ficha válida, la edición anula listo y solo el anfitrión inicia', () => {
  const f=lobby();
  denied(f.send(host,f.roomId,'room.ready',{ready:true}),'HERO_REQUIRED');
  denied(f.send(host,f.roomId,'room.start'),'MEMBERS_NOT_READY');
  denied(f.send(guest,f.roomId,'room.start'),'FORBIDDEN');
  const input=hero('Ada');
  accepted(f.send(host,f.roomId,'party.setHero',{hero:input}));
  input.attrs.fill(99);
  assert.equal(f.service.snapshot(host,f.roomId).snapshot.members[0].hero.attrs[0],5);
  accepted(f.send(host,f.roomId,'room.ready',{ready:true}));
  accepted(f.send(host,f.roomId,'party.setHero',{hero:hero('Ada II')}));
  assert.equal(f.service.snapshot(host,f.roomId).snapshot.members[0].ready,false);
  accepted(f.send(host,f.roomId,'room.ready',{ready:true}));
  accepted(f.send(guest,f.roomId,'party.setHero',{hero:hero('John')}));
  accepted(f.send(guest,f.roomId,'room.ready',{ready:true}));
  const room=accepted(f.send(host,f.roomId,'room.start'));
  assert.equal(room.status,'active');
  assert.equal(room.game.phase,'camp');
  assert.equal(room.gameRevision,1);
  assert.deepEqual(room.assignments,{p0:f.hostId,p1:f.guestId});
  assert.deepEqual(room.game.party.map(p=>p.name),['Ada II','John']);
  denied(f.send(guest,f.roomId,'party.setHero',{hero:hero()}),'INVALID_ROOM_PHASE');
  denied(f.join(stranger,f.inviteCode),'INVALID_ROOM_PHASE');
  denied(f.send(host,f.roomId,'game.create',{party:[hero()]}),'UNKNOWN_COMMAND');
});

test('solo el dueño del héroe activo puede actuar y terminar turno; el anfitrión no tiene privilegios de combate', () => {
  const f=launched();
  denied(f.send(guest,f.roomId,'game.startEncounter'),'FORBIDDEN');
  accepted(f.send(host,f.roomId,'game.startEncounter'));
  const before=f.service.snapshot(host,f.roomId).snapshot;
  const current=before.actorId;
  const own=current==='p0'?host:guest, other=own===host?guest:host;
  const otherActor=current==='p0'?'p1':'p0';
  denied(f.send(other,f.roomId,'game.endTurn',{actorId:current}),'NOT_YOUR_HERO');
  denied(f.send(other,f.roomId,'game.action',{actorId:current,action:'move',target:{x:0,y:0}}),'NOT_YOUR_HERO');
  denied(f.send(other,f.roomId,'game.endTurn',{actorId:otherActor}),'NOT_YOUR_TURN');
  denied(f.service.legalTargets(other,f.roomId,current,'move'),'NOT_YOUR_HERO');
  const targets=f.service.legalTargets(own,f.roomId,current,'move');
  assert.equal(targets.accepted,true);
  assert.ok(targets.targets.length);
  assert.deepEqual(f.service.snapshot(host,f.roomId).snapshot,before);
  const after=accepted(f.send(own,f.roomId,'game.action',{actorId:current,action:'move',target:targets.targets[0]}));
  assert.equal(after.seq,before.seq+1);
  assert.equal(after.gameRevision,before.gameRevision+1);
  assert.deepEqual(f.service.snapshot(other,f.roomId).snapshot,after);
  accepted(f.send(own,f.roomId,'game.endTurn',{actorId:current}));
  const next=f.service.snapshot(host,f.roomId).snapshot.actorId;
  assert.equal(next,otherActor);
  denied(f.send(own,f.roomId,'game.endTurn',{actorId:next}),'NOT_YOUR_HERO');
  const nextTargets=f.service.legalTargets(other,f.roomId,next,'move');
  assert.ok(nextTargets.targets.length);
  accepted(f.send(other,f.roomId,'game.action',{actorId:next,action:'move',target:nextTargets.targets[0]}));
  accepted(f.send(other,f.roomId,'game.endTurn',{actorId:next}));
});

test('los comandos obsoletos y los repetidos no vuelven a ejecutar la acción', () => {
  const f=battle();
  const before=f.service.snapshot(host,f.roomId).snapshot;
  const current=before.actorId, own=current==='p0'?host:guest, other=own===host?guest:host;
  const targets=f.service.legalTargets(own,f.roomId,current,'move').targets;
  const request=f.pack('game.action',{actorId:current,action:'move',target:targets[0]},
    {roomId:f.roomId,expectedSeq:before.seq});
  const first=f.service.dispatch(own,request);
  accepted(first);
  const committed=f.service.snapshot(host,f.roomId);
  assert.deepEqual(f.service.dispatch(own,structuredClone(request)),first);
  denied(f.service.dispatch(other,request),'COMMAND_ID_CONFLICT');
  denied(f.service.dispatch(own,{...request,payload:{...request.payload,target:{x:9,y:9}}}),'COMMAND_ID_CONFLICT');
  const stale=f.pack('game.endTurn',{actorId:current},{roomId:f.roomId,expectedSeq:before.seq});
  const rejected=denied(f.service.dispatch(own,stale),'STALE_SEQ');
  assert.deepEqual(f.service.dispatch(own,stale),rejected);
  assert.deepEqual(f.service.snapshot(host,f.roomId),committed);
  first.snapshot.game.party[0].hp=999;
  assert.deepEqual(f.service.snapshot(host,f.roomId),committed);
  assert.notEqual(f.service.dispatch(own,request).snapshot.game.party[0].hp,999);
});

test('también se deduplican la creación y la unión, incluso si el cliente reenvía una solicitud antigua', () => {
  const f=fixture();
  const create=f.pack('room.create',{name:'Luis'});
  const first=f.service.dispatch(host,create);
  accepted(first);
  assert.deepEqual(f.service.dispatch(host,create),first);
  denied(f.service.dispatch(host,{...create,payload:{name:'Luis II'}}),'COMMAND_ID_CONFLICT');
  const join=f.pack('room.join',{inviteCode:first.inviteCode,name:'John'});
  const joined=f.service.dispatch(guest,join);
  accepted(joined);
  assert.deepEqual(f.service.dispatch(guest,join),joined);
  assert.equal(f.service.snapshot(host,first.snapshot.id).snapshot.members.length,2);
});

test('salir del lobby libera un asiento, el anfitrión puede cerrar y no se abandona un combate en esta fase', () => {
  const f=lobby();
  const leave=f.pack('room.leave',{}, {roomId:f.roomId,expectedSeq:2});
  const result=f.service.dispatch(guest,leave);
  assert.equal(accepted(result).members.length,1);
  assert.deepEqual(f.service.dispatch(guest,leave),result);
  denied(f.service.snapshot(guest,f.roomId),'NOT_MEMBER');
  const joined=f.join(stranger,f.inviteCode,'Otro');
  assert.notEqual(joined.memberId,f.guestId);
  denied(f.send(stranger,f.roomId,'room.close'),'FORBIDDEN');
  const closed=accepted(f.send(host,f.roomId,'room.close'));
  assert.equal(closed.status,'closed');
  denied(f.join(guest,f.inviteCode),'ROOM_UNAVAILABLE');
  denied(f.send(host,f.roomId,'room.start'),'ROOM_CLOSED');
  const active=battle();
  denied(active.send(guest,active.roomId,'room.leave'),'INVALID_ROOM_PHASE');
  assert.equal(accepted(active.send(host,active.roomId,'room.close')).status,'closed');
});

test('dos salas simultáneas tienen motor, secuencia y azar independientes', () => {
  const f=fixture(), a=battle(launched(lobby(f))), b=battle(launched(lobby(f)));
  assert.notEqual(a.roomId,b.roomId);
  const sa=f.service.snapshot(host,a.roomId).snapshot, sb=f.service.snapshot(host,b.roomId).snapshot;
  assert.deepEqual(sa.game,sb.game);
  const actor=sa.actorId, own=actor==='p0'?host:guest;
  accepted(f.send(own,a.roomId,'game.endTurn',{actorId:actor}));
  assert.deepEqual(f.service.snapshot(host,b.roomId).snapshot,sb);
  assert.deepEqual(accepted(f.send(own,b.roomId,'game.endTurn',{actorId:actor})).game,
    f.service.snapshot(host,a.roomId).snapshot.game);
});

test('rechazos del propio motor no avanzan la secuencia ni la revisión jugable', () => {
  const f=battle();
  const before=f.service.snapshot(host,f.roomId);
  const actor=before.snapshot.actorId, own=actor==='p0'?host:guest;
  denied(f.send(own,f.roomId,'game.action',{actorId:actor,action:'move',target:{x:-1,y:0}}),'INVALID_TARGET');
  denied(f.send(own,f.roomId,'game.action',{actorId:actor,action:'unknown',target:{x:1,y:1}}),'UNSUPPORTED_ACTION');
  assert.deepEqual(f.service.snapshot(host,f.roomId),before);
});

test('un fallo inesperado conserva el último snapshot confirmado y bloquea la sala', () => {
  let fail=false;
  const f=battle(launched(lobby(fixture({
    createSession:options=>{
      const game=createCommandSession(options);
      return {...game,dispatch(command){
        const result=game.dispatch(command);
        if(fail)return {ok:false,code:'SESSION_FAILED',revision:game.status().revision};
        return result;
      }};
    }
  }))));
  const before=f.service.snapshot(host,f.roomId).snapshot;
  const actor=before.actorId, own=actor==='p0'?host:guest;
  fail=true;
  denied(f.send(own,f.roomId,'game.endTurn',{actorId:actor}),'ROOM_FAILED');
  const failed=f.service.snapshot(host,f.roomId).snapshot;
  assert.equal(failed.status,'failed');
  assert.equal(failed.seq,before.seq+1);
  assert.equal(failed.gameRevision,before.gameRevision);
  assert.deepEqual(failed.game,before.game);
  assert.equal(failed.actorId,null);
  denied(f.send(own,f.roomId,'game.endTurn',{actorId:actor}),'ROOM_FAILED');
  assert.equal(accepted(f.send(host,f.roomId,'room.close')).status,'closed');
});

test('validar una ficha en lobby no consume azar ni crea una campaña', () => {
  let calls=0;
  const game=createCommandSession({random:()=>{calls++;return 0.5}});
  assert.equal(game.validateCharacter(hero()),true);
  assert.equal(game.validateCharacter(hero('Bad',{attrs:Array(10).fill(99)})),false);
  assert.equal(game.snapshot(),null);
  assert.equal(game.status().revision,0);
  assert.equal(calls,0);
  assert.equal(game.dispatch({type:'game.create',party:[hero()]}).ok,true);
  assert.equal(game.validateCharacter(hero()),false);
});

test('la salida del anfitrión cierra el lobby para nuevas uniones', () => {
  const f=lobby();
  assert.equal(accepted(f.send(host,f.roomId,'room.leave')).status,'closed');
  denied(f.service.snapshot(host,f.roomId),'NOT_MEMBER');
  assert.equal(f.service.snapshot(guest,f.roomId).snapshot.status,'closed');
  denied(f.join(stranger,f.inviteCode),'ROOM_UNAVAILABLE');
});

test('una semilla ausente no abre un motor con azar no controlado', () => {
  const f=fixture({makeSeed:()=>undefined});
  denied(f.create(),'SERVICE_FAILED');
});

test('una credencial limitada a una sala falla cerrada si el código no se puede situar en ella', () => {
  const {service,create,pack} = fixture();
  const own = create(), other = create(stranger,'Otra');
  accepted(own);
  accepted(other);
  const join = (inviteCode,scope=own.snapshot.id) =>
    service.dispatch(guest,pack('room.join',{inviteCode,name:'John'}),scope);
  assert.equal(join('codigo-inexistente').error,'ROOM_UNAVAILABLE');
  assert.equal(join(other.inviteCode).error,'ROOM_SCOPE');
  assert.equal(service.dispatch(guest,pack('room.create',{name:'John'}),own.snapshot.id).error,'ROOM_SCOPE');
  assert.equal(service.snapshot(guest,other.snapshot.id).accepted,false);
  accepted(join(own.inviteCode));
  const close = pack('room.close',{},{roomId:other.snapshot.id,expectedSeq:other.seq});
  assert.equal(service.dispatch(guest,close,own.snapshot.id).error,'ROOM_SCOPE');
});
