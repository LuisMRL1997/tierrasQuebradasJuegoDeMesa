import {hasFields,isRecord} from '../engine/command-character.mjs';
import {MAX_MEMBERS,isEntryCommand,parseRoomCommand,validSubject,validToken} from './room-protocol.mjs';

const invalid = () => {throw new Error('Registro privado de sala inválido');};
const count = n=>Number.isSafeInteger(n) && n>=0;
const unique = items=>new Set(items).size===items.length;
function sameJson(a,b) {
  if (a===b) return true;
  if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length && keys.every(key=>Object.hasOwn(b,key) && sameJson(a[key],b[key]));
}
const pairs = (items,key)=>Array.isArray(items) &&
  items.every(item=>Array.isArray(item) && item.length===2 && key(item[0])) &&
  unique(items.map(item=>item[0]));

// Solo se lee un registro privado previamente verificado por el servidor.
// No se usa este formato para aceptar estado, identidades o permisos del cliente.
export function validateRoomState(state,game) {
  if (!hasFields(state,['id','ownerMemberId','members','usedMemberIds','status','seq','gameRevision','assignments','game']) ||
    !validToken(state.id) || !validToken(state.ownerMemberId) ||
    !['lobby','active','closed','failed'].includes(state.status) ||
    !count(state.seq) || state.seq<1 || !count(state.gameRevision) ||
    state.gameRevision>=state.seq ||
    !Array.isArray(state.members) || state.members.length>MAX_MEMBERS ||
    !Array.isArray(state.usedMemberIds) || state.usedMemberIds.length>state.seq ||
    !state.usedMemberIds.every(validToken) || !unique(state.usedMemberIds) ||
    !state.usedMemberIds.includes(state.ownerMemberId) || !pairs(state.assignments,validToken)) invalid();

  const {revision,failed,actorId} = game.status();
  const snapshot = game.snapshot();
  if (failed || revision!==state.gameRevision || (revision===0)!==(snapshot===null) ||
    (state.status==='lobby' && revision!==0) || (state.status==='active' && revision===0)) invalid();
  const used = new Set(state.usedMemberIds);
  for (const member of state.members) {
    if (!hasFields(member,['subject','id','name','hero','ready']) ||
      !validSubject(member.subject) || !validToken(member.id) || !used.has(member.id) ||
      typeof member.name!=='string' || member.name.trim()!==member.name || !member.name || member.name.length>80 ||
      typeof member.ready!=='boolean' || (member.ready && member.hero===null) ||
      (member.hero!==null && (!isRecord(member.hero) || (!revision && !game.validateCharacter(member.hero)))) ||
      (revision && (!member.ready || !member.hero))) invalid();
  }
  const memberIds = state.members.map(m=>m.id);
  if (!unique(memberIds) || !unique(state.members.map(m=>m.subject)) ||
    ((state.status!=='closed' || revision>0) && !memberIds.includes(state.ownerMemberId))) invalid();
  if (!revision) {
    if (state.assignments.length) invalid();
    return;
  }
  const campaign=state.game.kind==='campaign';
  const firstCommand=state.game.commands?.[0];
  const roster=state.members.map(member=>member.hero);
  // Protocol-normalized JSON may reorder keys in storage; compare data, not serialization order.
  if (!campaign && (firstCommand?.type!=='game.create' || !sameJson(firstCommand.party,roster))) invalid();
  if (!Array.isArray(snapshot.party) || snapshot.party.length!==memberIds.length ||
    state.assignments.length!==memberIds.length ||
    !snapshot.party.every((hero,i)=>state.assignments[i][0]===hero.id && state.assignments[i][1]===memberIds[i]) ||
    (actorId!==null && !state.assignments.some(([id])=>id===actorId))) invalid();
}

function receiptMap(items,{subject,room,roomId,rooms,add}) {
  if (!pairs(items,validToken)) invalid();
  for (const [commandId,receipt] of items) {
    add();
    if (!hasFields(receipt,['subject','fingerprint','response']) || !validSubject(receipt.subject) ||
      (subject!==undefined && receipt.subject!==subject) ||
      typeof receipt.fingerprint!=='string' || receipt.fingerprint.length>16384) invalid();
    let parsed;
    try {parsed = parseRoomCommand(JSON.parse(receipt.fingerprint));} catch {invalid();}
    if (!parsed.ok || parsed.fingerprint!==receipt.fingerprint || parsed.command.commandId!==commandId ||
      (room ? isEntryCommand(parsed.command.type) || parsed.command.roomId!==roomId :
        !isEntryCommand(parsed.command.type))) invalid();
    const response = receipt.response;
    if (!isRecord(response) || response.commandId!==commandId || typeof response.accepted!=='boolean') invalid();
    if (response.accepted) {
      const extra = room ? (parsed.command.type==='room.invite'?['inviteCode']:[]) :
        parsed.command.type!=='room.join'?['memberId','inviteCode']:['memberId'];
      if (!hasFields(response,['commandId','accepted','seq','snapshot',...extra]) ||
        !count(response.seq) || response.seq<1 || !isRecord(response.snapshot) ||
        response.snapshot.seq!==response.seq) invalid();
      const savedRoom = rooms.get(response.snapshot.id)?.room;
      if (!savedRoom || (room && room!==savedRoom) || response.seq>savedRoom.seq ||
        (!room && !validToken(response.memberId)) ||
        (extra.includes('inviteCode') && !validToken(response.inviteCode))) invalid();
    } else if (!hasFields(response,['commandId','accepted','seq','error']) ||
        typeof response.error!=='string' ||
        (room ? !count(response.seq) || response.seq<1 || response.seq>room.seq : response.seq!==null)) invalid();
  }
  return new Map(items);
}

export function restoreRoomRegistry(state,{rooms,invitations,entryReceipts,restoreSession,maxRooms,maxReceipts,restoreRoom}) {
  if (!hasFields(state,['rooms','invitations','entryReceipts']) || !Array.isArray(state.rooms) ||
    !pairs(state.invitations,validToken) || !pairs(state.entryReceipts,validSubject)) invalid();
  if (state.rooms.length>maxRooms) throw new RangeError('Capacidad de salas superada');
  let receiptCount=0;
  const add=()=>{if (++receiptCount>maxReceipts) throw new RangeError('Capacidad de recibos superada');};
  for (const item of state.rooms) {
    if (!hasFields(item,['room','receipts']) || !isRecord(item.room) ||
      !validToken(item.room.id) || rooms.has(item.room.id)) invalid();
    const game=restoreSession(item.room.game);
    rooms.set(item.room.id,{room:restoreRoom(item.room,game),receipts:null});
  }
  for (const item of state.rooms) {
    const entry=rooms.get(item.room.id);
    entry.receipts=receiptMap(item.receipts,{room:entry.room,roomId:item.room.id,rooms,add});
  }
  const invited=new Set();
  for (const [code,invitation] of state.invitations) {
    if (!hasFields(invitation,['roomId','expiresAt']) || !rooms.has(invitation.roomId) ||
      invited.has(invitation.roomId) ||
      (invitation.expiresAt!==null && !count(invitation.expiresAt))) invalid();
    invited.add(invitation.roomId);
    invitations.set(code,{roomId:invitation.roomId,expiresAt:invitation.expiresAt??Infinity});
  }
  if (invited.size!==rooms.size) invalid();
  for (const [subject,items] of state.entryReceipts) {
    if (!Array.isArray(items) || !items.length) invalid();
    entryReceipts.set(subject,receiptMap(items,{subject,rooms,add}));
  }
  return receiptCount;
}
