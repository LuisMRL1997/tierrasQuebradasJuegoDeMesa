import {parseRoomCommand,isEntryCommand,validToken} from './room-protocol.mjs';
export function normalizeServerUrl(value, pageProtocol = '') {
  const url = new URL(value.trim());
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname!=='/' || url.search || url.hash) throw new Error('Introduce solo el origen del servidor (http o https).');
  if (pageProtocol==='https:' && url.protocol!=='https:') throw new Error('Una página HTTPS necesita un servidor HTTPS.');
  return url.origin;
}


export const SESSION_KEY='tq:online:session:v1';
export const REMEMBERED_KEY='tq:online:remembered:v1';

// No guardar snapshots, ni conceder permisos usando los datos del navegador.
export function validateRoomSession(record,pageProtocol='') {
  if (!record || record.version!==1 || typeof record.baseUrl!=='string' ||
      normalizeServerUrl(record.baseUrl,pageProtocol)!==record.baseUrl ||
      typeof record.token!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(record.token) ||
      !Number.isSafeInteger(record.expiresAt)||record.expiresAt<=0 ||
      !(record.roomId===null ? record.memberId===null&&record.inviteCode===null :
        validToken(record.roomId)&&validToken(record.memberId)&&(record.inviteCode===null||validToken(record.inviteCode))))
    throw new Error('INVALID_SESSION');
  let pending=null;
  if (record.pending!==null) {
    const parsed=parseRoomCommand(record.pending);
    if (!parsed.ok || (isEntryCommand(parsed.command.type)?record.roomId!==null:parsed.command.roomId!==record.roomId))
      throw new Error('INVALID_SESSION');
    pending=parsed.command;
  }
  return {version:1,baseUrl:record.baseUrl,token:record.token,expiresAt:record.expiresAt,
    roomId:record.roomId,memberId:record.memberId,inviteCode:record.inviteCode,pending};
}

export function readRoomSession(storage,key,pageProtocol='') {
  try {
    const raw=storage?.getItem(key);
    if (!raw || raw.length>32768) return null;
    const record=JSON.parse(raw);
    return {...validateRoomSession(record,pageProtocol),remember:record.remember===true};
  } catch {return null;}
}
