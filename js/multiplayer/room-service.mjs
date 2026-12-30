import {createCommandSession} from '../engine/command-session.mjs';
import {createRoom} from './room.mjs';
import {restoreRoomRegistry} from './room-checkpoint-state.mjs';
import {isEntryCommand, MAX_MEMBERS, parseRoomCommand, validSubject, validToken} from './room-protocol.mjs';

// Identidades generadas por el servicio, no por el mensaje del jugador.
// El gateway entrega el subject autenticado como argumento separado.
const secureId = () => globalThis.crypto.randomUUID();

export function createRoomService({
  makeId = secureId,
  makeSeed = secureId,
  createSession = createCommandSession,
  now = Date.now,
  invitationTtlMs = Infinity,
  maxRooms = Infinity,
  maxReceipts = Infinity,
  restoreSession,
  record
} = {}) {
  const rooms = new Map(), invitations = new Map(), entryReceipts = new Map();
  let busy = false, receiptCount = 0;
  const checkpointable = typeof restoreSession==='function';
  if (record!==undefined) {
    if (!checkpointable) throw new TypeError('Se requiere un adaptador privado de recuperación');
    receiptCount = restoreRoomRegistry(structuredClone(record),{
      rooms,invitations,entryReceipts,restoreSession,maxRooms,maxReceipts,
      restoreRoom: (state,game)=>createRoom({id:state.id,game,checkpointable,restored:state})
    });
  }

  function checkpoint() {
    if (busy) throw new Error('No se puede guardar un servicio ocupado');
    return structuredClone({
      rooms:[...rooms.values()].map(({room,receipts})=>({room:room.checkpoint(),receipts:[...receipts]})),
      invitations:[...invitations].map(([code,invite])=>[
        code,{roomId:invite.roomId,expiresAt:invite.expiresAt===Infinity?null:invite.expiresAt}
      ]),
      entryReceipts:[...entryReceipts].map(([subject,receipts])=>[subject,[...receipts]])
    });
  }

  function uniqueId(kind, exists) {
    for(let attempt=0;attempt<8;attempt++) {
      const id = makeId(kind);
      if (validToken(id) && !exists(id)) return id;
    }
    throw new Error('No se pudo generar un identificador único');
  }

  const reject = (commandId,error,seq=null) => ({commandId,accepted:false,seq,error});
  const accept = (commandId,room,extra={}) => ({
    commandId,accepted:true,seq:room.seq,snapshot:room.snapshot(),...extra
  });
  const newMember = (subject,name,id) => ({subject,name:name.trim(),id,hero:null,ready:false});

  function findReceipt(receipts,subject,{commandId},fingerprint,seq=null) {
    const recorded = receipts.get(commandId);
    if (!recorded) return null;
    if (recorded.subject!==subject || recorded.fingerprint!==fingerprint) {
      return reject(commandId,'COMMAND_ID_CONFLICT',seq);
    }
    return structuredClone(recorded.response);
  }
  function remember(receipts,subject,command,fingerprint,response) {
    receipts.set(command.commandId,{subject,fingerprint,response:structuredClone(response)});
    receiptCount++;
    return response;
  }

  function create(subject,{commandId,payload}) {
    if (rooms.size>=maxRooms) return reject(commandId,'ROOM_CAPACITY');
    const roomId = uniqueId('room',id=>rooms.has(id));
    const inviteCode = uniqueId('invite',code=>invitations.has(code));
    const memberId = uniqueId('member',()=>false);
    const randomSeed = makeSeed();
    if (!(typeof randomSeed==='string' && randomSeed.length) && !Number.isFinite(randomSeed)) {
      throw new Error('Semilla de sala inválida');
    }
    const room = createRoom({
      id:roomId,owner:newMember(subject,payload.name,memberId),
      game:createSession({randomSeed}),checkpointable
    });
    rooms.set(roomId,{room,receipts:new Map()});
    invitations.set(inviteCode,{roomId,expiresAt:now()+invitationTtlMs});
    return accept(commandId,room,{memberId,inviteCode});
  }

  function join(subject,{commandId,payload}) {
    const invitation = invitations.get(payload.inviteCode);
    if (!invitation || now()>=invitation.expiresAt) return reject(commandId,'ROOM_UNAVAILABLE');
    const room = rooms.get(invitation.roomId)?.room;
    if (!room || room.status==='closed' || room.status==='failed') return reject(commandId,'ROOM_UNAVAILABLE');
    if (room.status!=='lobby') return reject(commandId,'INVALID_ROOM_PHASE');
    if (room.hasMember(subject)) return reject(commandId,'ALREADY_MEMBER');
    if (room.size>=MAX_MEMBERS) return reject(commandId,'ROOM_FULL');
    const memberId = uniqueId('member',id=>room.hasUsedMemberId(id));
    const error = room.join(newMember(subject,payload.name,memberId));
    return error ? reject(commandId,error) : accept(commandId,room,{memberId});
  }

  function entry(subject,command,fingerprint) {
    const receipts = entryReceipts.get(subject) ?? new Map();
    const replay = findReceipt(receipts,subject,command,fingerprint);
    if (replay) return replay;
    if (receiptCount>=maxReceipts) return reject(command.commandId,'SERVICE_CAPACITY');
    if (!entryReceipts.has(subject)) entryReceipts.set(subject,receipts);
    let response;
    try {
      response = command.type==='room.create' ? create(subject,command) : join(subject,command);
    } catch {
      response = reject(command.commandId,'SERVICE_FAILED');
    }
    return remember(receipts,subject,command,fingerprint,response);
  }

  function scoped(subject,command,fingerprint) {
    const record = rooms.get(command.roomId);
    if (!record) return reject(command.commandId,'ROOM_UNAVAILABLE');
    const {room,receipts} = record;
    if (!room.hasMember(subject)) {
      // Permitir únicamente el reenvío exacto de la salida ya confirmada.
      const prior = receipts.get(command.commandId);
      if (command.type==='room.leave' && prior?.subject===subject &&
        prior.fingerprint===fingerprint && prior.response.accepted) return structuredClone(prior.response);
      return reject(command.commandId,'NOT_MEMBER');
    }
    const replay = findReceipt(receipts,subject,command,fingerprint,room.seq);
    if (replay) return replay;
    if (receiptCount>=maxReceipts) return reject(command.commandId,'SERVICE_CAPACITY',room.seq);
    let response;
    if (command.expectedSeq!==room.seq) {
      response = reject(command.commandId,'STALE_SEQ',room.seq);
    } else {
      const error = room.execute(subject,command);
      response = error ? reject(command.commandId,error,room.seq) : accept(command.commandId,room);
    }
    return remember(receipts,subject,command,fingerprint,response);
  }

  function dispatch(subject,input) {
    if (!validSubject(subject)) return reject(null,'INVALID_SUBJECT');
    if (busy) return reject(null,'SERVICE_BUSY');
    busy = true;
    try {
      const parsed = parseRoomCommand(input);
      if (!parsed.ok) return reject(parsed.commandId,parsed.error);
      const {command,fingerprint} = parsed;
      return isEntryCommand(command.type) ? entry(subject,command,fingerprint) : scoped(subject,command,fingerprint);
    } finally {
      busy = false;
    }
  }

  function readRoom(subject,roomId) {
    if (!validSubject(subject)) return {error:'INVALID_SUBJECT'};
    if (busy) return {error:'SERVICE_BUSY'};
    if (!validToken(roomId)) return {error:'INVALID_COMMAND'};
    const room = rooms.get(roomId)?.room;
    if (!room) return {error:'ROOM_UNAVAILABLE'};
    if (!room.hasMember(subject)) return {error:'NOT_MEMBER'};
    return {room};
  }

  function snapshot(subject,roomId) {
    const {room,error} = readRoom(subject,roomId);
    if (error) return {accepted:false,error,seq:null};
    return {accepted:true,seq:room.seq,snapshot:room.snapshot()};
  }

  function legalTargets(subject,roomId,actorId,action) {
    const {room,error} = readRoom(subject,roomId);
    if (error) return {accepted:false,error,seq:null};
    if (!validToken(actorId) || !validToken(action)) return {accepted:false,error:'INVALID_COMMAND',seq:room.seq};
    busy = true;
    try {
      const result = room.legalTargets(subject,actorId,action);
      return result.error ? {accepted:false,error:result.error,seq:room.seq} :
        {accepted:true,seq:room.seq,targets:structuredClone(result.targets)};
    } finally {
      busy = false;
    }
  }

  return Object.freeze({dispatch,snapshot,legalTargets,...(checkpointable ? {checkpoint} : {})});
}
