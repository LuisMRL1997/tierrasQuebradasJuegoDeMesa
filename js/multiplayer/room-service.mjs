import {createCommandSession} from '../engine/command-session.mjs';
import {createRoom} from './room.mjs';
import {restoreRoomRegistry} from './room-checkpoint-state.mjs';
import {isEntryCommand, MAX_MEMBERS, parseRoomCommand, validSubject, validToken} from './room-protocol.mjs';

// Identidades generadas por el servicio, no por el mensaje del jugador.
// El gateway entrega el subject autenticado como argumento separado.
// Diez símbolos sin ambiguos (I, L, O, U): 50 bits, dictables entre amigos.
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// Una campaña admite muchas órdenes: solo se recuerdan las últimas de cada sala. Una orden
// antigua repetida no vuelve a ejecutarse porque su secuencia ya no es la actual.
const CAMPAIGN_RECEIPTS = 64;
const inviteCode = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(10)),
  byte => CODE_ALPHABET[byte % 32]).join('');
const secureId = kind => kind === 'invite' ? inviteCode() : globalThis.crypto.randomUUID();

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

  function create(subject,{commandId,type,payload}) {
    if (rooms.size>=maxRooms) return reject(commandId,'ROOM_CAPACITY');
    const roomId = uniqueId('room',id=>rooms.has(id));
    const inviteCode = uniqueId('invite',code=>invitations.has(code));
    const memberId = uniqueId('member',()=>false);
    const randomSeed = makeSeed();
    if (!(typeof randomSeed==='string' && randomSeed.length) && !Number.isFinite(randomSeed)) {
      throw new Error('Semilla de sala inválida');
    }
    const kind = type==='room.createCampaign' ? 'campaign' : 'combat';
    const room = createRoom({
      id:roomId,owner:newMember(subject,payload.name,memberId),
      game:createSession({randomSeed,kind}),kind,checkpointable
    });
    rooms.set(roomId,{room,receipts:new Map()});
    invitations.set(inviteCode,{roomId,expiresAt:now()+invitationTtlMs});
    return accept(commandId,room,{memberId,inviteCode});
  }

  // Comprueba un código sin consumirlo ni revelar nada a quien no lo tiene.
  function invitedRoom(code) {
    const invitation = invitations.get(code);
    if (!invitation) return {error:'ROOM_UNAVAILABLE'};
    if (now()>=invitation.expiresAt) return {error:'INVITE_EXPIRED'};
    const room = rooms.get(invitation.roomId)?.room;
    if (!room || room.status==='closed' || room.status==='failed') return {error:'ROOM_CLOSED'};
    if (room.status!=='lobby') return {error:'INVALID_ROOM_PHASE'};
    if (room.size>=MAX_MEMBERS) return {error:'ROOM_FULL'};
    return {room,roomId:invitation.roomId};
  }

  function invitation(code) {
    const {roomId,error} = invitedRoom(code);
    return error ? {accepted:false,error} : {accepted:true,roomId};
  }

  function join(subject,{commandId,payload},scope) {
    // Una credencial limitada a una sala solo entra con un código que el servicio sitúe en ella.
    const invitedScope = invitations.get(payload.inviteCode)?.roomId;
    if (scope!==undefined && invitedScope!==scope)
      return reject(commandId,invitedScope===undefined ? 'ROOM_UNAVAILABLE' : 'ROOM_SCOPE');
    const {room,error:closed} = invitedRoom(payload.inviteCode);
    // El comando conserva su contrato; el detalle solo se da al pedir la identidad por código.
    if (closed) return reject(commandId,['INVITE_EXPIRED','ROOM_CLOSED'].includes(closed) ? 'ROOM_UNAVAILABLE' : closed);
    if (room.hasMember(subject)) return reject(commandId,'ALREADY_MEMBER');
    const memberId = uniqueId('member',id=>room.hasUsedMemberId(id));
    const error = room.join(newMember(subject,payload.name,memberId));
    return error ? reject(commandId,error) : accept(commandId,room,{memberId});
  }

  function entry(subject,command,fingerprint,scope) {
    const receipts = entryReceipts.get(subject) ?? new Map();
    const replay = findReceipt(receipts,subject,command,fingerprint);
    if (replay) return replay;
    if (receiptCount>=maxReceipts) return reject(command.commandId,'SERVICE_CAPACITY');
    if (!entryReceipts.has(subject)) entryReceipts.set(subject,receipts);
    let response;
    try {
      response = command.type!=='room.join' ? create(subject,command) : join(subject,command,scope);
    } catch {
      response = reject(command.commandId,'SERVICE_FAILED');
    }
    return remember(receipts,subject,command,fingerprint,response);
  }

  // Un código por sala: renovar invalida el anterior y cerrar lo deja caducado.
  function reissue(roomId,open) {
    const [previous] = [...invitations].find(([,invite])=>invite.roomId===roomId);
    const code = open ? uniqueId('invite',value=>invitations.has(value)) : previous;
    invitations.delete(previous);
    invitations.set(code,{roomId,expiresAt:open ? now()+invitationTtlMs : now()});
    return code;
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
      if (!error && command.type==='room.close' && room.kind==='campaign') discard(record);
      response = error ? reject(command.commandId,error,room.seq) : accept(command.commandId,room,
        command.type==='room.invite' ? {inviteCode:reissue(command.roomId,command.payload.open)} : {});
    }
    remember(receipts,subject,command,fingerprint,response);
    if (room.kind==='campaign') trim(receipts);
    return response;
  }

  // Los recibos anteriores llevan copias de la partida: se van con ella.
  function discard({room,receipts}) {
    room.discardGame(createSession({randomSeed:makeSeed(),kind:'campaign'}));
    receiptCount-=receipts.size;
    receipts.clear();
  }

  function trim(receipts) {
    for (const commandId of receipts.keys()) {
      if (receipts.size<=CAMPAIGN_RECEIPTS) return;
      receipts.delete(commandId);
      receiptCount--;
    }
  }

  function dispatch(subject,input,scope) {
    if (!validSubject(subject)) return reject(null,'INVALID_SUBJECT');
    if (busy) return reject(null,'SERVICE_BUSY');
    busy = true;
    try {
      const parsed = parseRoomCommand(input);
      if (!parsed.ok) return reject(parsed.commandId,parsed.error);
      const {command,fingerprint} = parsed;
      if (scope!==undefined && command.type!=='room.join' && command.roomId!==scope)
        return reject(command.commandId,'ROOM_SCOPE');
      return isEntryCommand(command.type) ? entry(subject,command,fingerprint,scope) : scoped(subject,command,fingerprint);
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

  // Héroe que maneja esta identidad en una partida en curso; solo lectura, para la posición en vivo.
  function heroOf(subject,roomId) {
    const {room,error} = readRoom(subject,roomId);
    const heroId = !error && room.status==='active' ? room.heroOf(subject) : null;
    return heroId ? {accepted:true,heroId} : {accepted:false,error:error??'INVALID_ROOM_PHASE'};
  }

  return Object.freeze({dispatch,snapshot,legalTargets,invitation,heroOf,...(checkpointable ? {checkpoint} : {})});
}
