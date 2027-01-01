import {readRoomEvents} from './room-event-stream.mjs';
import {PROTOCOL_VERSION, isEntryCommand, validToken} from './room-protocol.mjs';

import {normalizeServerUrl,validateRoomSession} from './room-session.mjs';
export {normalizeServerUrl};

const terminalErrors = new Set(['NOT_MEMBER','ROOM_UNAVAILABLE','UNAUTHORIZED','INVALID_TOKEN','TOKEN_EXPIRED']);
function secureId() {
  // randomUUID requiere un contexto seguro; getRandomValues también permite
  // una prueba LAN explícita sin depender de Math.random.
  const crypto=globalThis.crypto;
  if (typeof crypto.randomUUID==='function') return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}
const validSnapshot = data => data?.accepted===true && validToken(data.snapshot?.id) &&
  Number.isSafeInteger(data.seq) && data.seq===data.snapshot.seq && Array.isArray(data.snapshot.members);

export function createRoomClient({
  baseUrl, fetch:request = globalThis.fetch.bind(globalThis),
  makeId = secureId, retryDelay=1000, sessionStore, now=Date.now, getAccessKey=()=>''
}) {
  const base = normalizeServerUrl(baseUrl);
  const lifecycle = new AbortController();
  const listeners = new Set();
  const presenceListeners = new Set();
  let posting = false;
  let token, expiresAt, roomId=null, memberId=null, inviteCode=null, snapshot=null;
  let saved=false;
  let connection='idle', error=null, busy=false, pending=null, disposed=false;
  let stream=null, timer=null, attempts=0, recovering=false;

  const view = () => ({snapshot:structuredClone(snapshot),memberId,inviteCode,connection,error,busy,pending:!!pending,hasRoom:!!roomId,saved});
  const emit = () => { if (!disposed) for (const listener of listeners) listener(view()); };
  function subscribe(listener) {
    listeners.add(listener);
    listener(view());
    return () => listeners.delete(listener);
  }
  function persist() {
    if (!sessionStore || !token) return;
    try {
      sessionStore.save(validateRoomSession({version:1,baseUrl:base,token,expiresAt,roomId,memberId,inviteCode,pending}));
      saved=true;
    } catch {saved=false;throw new Error('SESSION_STORAGE_FAILED');}
  }
  function apply(data) {
    if (!validSnapshot(data)) throw new Error('INVALID_SNAPSHOT');
    if (roomId && data.snapshot.id!==roomId) throw new Error('INVALID_ROOM');
    if (!snapshot || data.seq>snapshot.seq) snapshot=structuredClone(data.snapshot);
    roomId=snapshot.id;
    if (snapshot.status==='closed') {
      connection='closed';
      stopStream();
    }
  }
  function headers(json=false) {
    return {...(token?{Authorization:'Bearer '+token}:{}),...(json?{'Content-Type':'application/json'}:{})};
  }
  async function json(path, body) {
    if (disposed) throw new Error('CLIENT_DISPOSED');
    const response=await request(base+path,{
      method:body===undefined?'GET':'POST',headers:headers(body!==undefined),
      ...(body===undefined?{}:{body:JSON.stringify(body)}),
      credentials:'omit',cache:'no-store',redirect:'error',
      signal:AbortSignal.any([lifecycle.signal,AbortSignal.timeout(12000)])
    });
    const data=await response.json();
    if (!response.ok) {
      const code=typeof data.error==='string'?data.error:'HTTP_'+response.status;
      if (path!=='/api/v1/guests' && (response.status===401 || response.status===403)) unavailable(code);
      throw Object.assign(new Error(code),{httpError:code});
    }
    return data;
  }
  function stopStream() {
    clearTimeout(timer); timer=null;
    const previous=stream;
    stream=null;
    previous?.abort();
  }
  function unavailable(code) {
    if (code==='NOT_MEMBER' && pending?.type==='room.leave') {
      stopStream();connection='offline';error='ACK_UNKNOWN';emit();return;
    }
    stopStream(); connection='unavailable'; error=code; emit();
  }
  const route=()=>'/api/v1/rooms/'+encodeURIComponent(roomId);
  async function refresh() {
    if (!roomId) throw new Error('NO_ROOM');
    const requestedRoom=roomId;
    const data=await json(route());
    if (roomId!==requestedRoom || disposed) return data;
    if (data.accepted) {
      if (!validSnapshot(data)) throw new Error('INVALID_SNAPSHOT');
      if (!data.snapshot.members.some(member=>member.id===memberId)) {unavailable('NOT_MEMBER');return data;}
      apply(data);
    }
    else if (terminalErrors.has(data.error)) unavailable(data.error);
    emit();
    return data;
  }
  async function targets(actorId,action) {
    if (!snapshot || connection!=='live' || busy || pending) throw new Error('NOT_SYNCHRONIZED');
    const roomId=snapshot.id;
    const data=await json(route()+'/targets?'+new URLSearchParams({actorId,action}));
    if(snapshot?.id!==roomId || disposed) return {accepted:false,error:'STALE_SEQ',seq:null};
    if (terminalErrors.has(data.error)) unavailable(data.error);
    if (data.seq>snapshot.seq) await refresh();
    return data;
  }
  // Posición en vivo: se descarta si falla o si la anterior sigue en camino.
  async function presence(pose) {
    if (posting || !snapshot || connection!=='live') return;
    posting=true;
    try { await json(route()+'/presence',pose); } catch { /* la siguiente lectura la sustituye */ }
    finally { posting=false; }
  }
  function onPresence(listener) {
    presenceListeners.add(listener);
    return () => presenceListeners.delete(listener);
  }
  function reconnect() {
    if (disposed || !roomId || recovering || ['closed','unavailable'].includes(connection) || pending) return;
    stopStream(); attempts=0;
    if (!snapshot) {void recoverSnapshot();return;}
    void connect();
  }
  function scheduleReadRecovery(code='CONNECTION_LOST') {
    if (disposed || pending || !roomId || ['closed','unavailable'].includes(connection)) return;
    attempts++;
    connection=attempts<=5?'reconnecting':'offline';
    if (error!=='SESSION_STORAGE_FAILED') error=code;
    if (attempts<=5) timer=setTimeout(()=>{
      timer=null;void recoverSnapshot();
    },Math.min(retryDelay*2**(attempts-1),15000));
    emit();
  }
  async function recoverSnapshot() {
    if (disposed || recovering || pending || !roomId || ['closed','unavailable'].includes(connection)) return;
    recovering=true;
    connection=attempts?'reconnecting':'connecting';emit();
    try {
      const result=await refresh();
      if (disposed || ['closed','unavailable'].includes(connection)) return;
      if (result.accepted) {
        if (error!=='SESSION_STORAGE_FAILED') error=null;
        void connect();
      } else {
        scheduleReadRecovery(result.error);
      }
    } catch (failure) {
      // Un socket del proceso anterior puede fallar en el primer GET.
      // Solo repetir la lectura autorizada, nunca los comandos pendientes.
      scheduleReadRecovery(failure.httpError);
    } finally {recovering=false;}
  }
  async function resume(record) {
    if (token||busy||disposed) throw new Error('CLIENT_BUSY');
    const restored=validateRoomSession(record);
    if (restored.baseUrl!==base) throw new Error('INVALID_SESSION');
    ({token,expiresAt,roomId,memberId,inviteCode,pending}=restored);
    saved=true;
    if (now()>=expiresAt) {unavailable('TOKEN_EXPIRED');return;}
    // No consultar una sala ni reenviar a ciegas si la última acción (incluido salir)
    // pudo haberse confirmado. El usuario decide repetir exactamente ese comando.
    if (pending) {connection='offline';error='ACK_UNKNOWN';emit();return;}
    if (roomId) await recoverSnapshot();
    else emit();
  }
  async function connect() {
    if (disposed || !snapshot || snapshot.status==='closed') return;
    const controller=new AbortController();
    stream=controller;
    connection=attempts?'reconnecting':'connecting';
    emit();
    let watchdog;
    const activity=()=>{
      clearTimeout(watchdog);
      watchdog=setTimeout(()=>controller.abort(),35000);
    };
    activity();
    try {
      const response=await request(base+route()+'/events',{
        headers:headers(),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal
      });
      if (stream!==controller) return;
      if (!response.ok) {
        const data=await response.json();
        if (response.status===401 || response.status===403 || terminalErrors.has(data.error)){
          unavailable(data.error || 'HTTP_'+response.status);return;
        }
        throw new Error('HTTP_'+response.status);
      }
      if (!response.headers.get('content-type')?.startsWith('text/event-stream')) throw new Error('INVALID_STREAM');
      await readRoomEvents(response.body,({type,data})=>{
        if (stream!==controller || disposed) return;
        if (type==='room.unavailable') { unavailable(data.error || 'ROOM_UNAVAILABLE');return; }
        if (type==='room.presence') { for (const listener of presenceListeners) listener(data.presence); return; }
        if (type!=='room.snapshot') return;
        apply(data);
        if (snapshot.status!=='closed') {
          connection='live';attempts=0;
          if (!busy && !pending && error==='CONNECTION_LOST') error=null;
        }
        emit();
      },activity);
    } catch { /* Reanudar desde el snapshot, nunca reenviar una acción automáticamente. */ }
    finally {
      clearTimeout(watchdog);
      controller.abort();
      if (stream===controller) {
        stream=null;
        if (!disposed && !['closed','unavailable'].includes(connection)){
          attempts++;
          connection=attempts<=5?'reconnecting':'offline';
          if (!pending) error='CONNECTION_LOST';
          emit();
          if (attempts<=5) timer=setTimeout(()=>{timer=null;void connect();},Math.min(retryDelay*2**(attempts-1),15000));
        }
      }
    }
  }
  async function ensureGuest(inviteCode) {
    if (token) return;
    const accessKey=getAccessKey();
    if (accessKey) {
      const url=new URL(base);
      if (url.protocol!=='https:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))
        throw Object.assign(new Error('HTTPS_REQUIRED'),{httpError:'HTTPS_REQUIRED'});
      if (typeof accessKey!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(accessKey))
        throw Object.assign(new Error('ACCESS_DENIED'),{httpError:'ACCESS_DENIED'});
    }
    // Sin clave privada, el código de la sala basta para una identidad limitada a ella.
    const guest=await json('/api/v1/guests',accessKey?{accessKey}:inviteCode?{inviteCode}:{});
    if (guest.protocol!==PROTOCOL_VERSION || typeof guest.token!=='string' || !guest.token) throw new Error('INVALID_GUEST');
    token=guest.token;expiresAt=guest.expiresAt;
  }
  async function transmit() {
    const command=pending;
    persist(); // antes de una posible mutación remota
    const result=await json('/api/v1/commands',command);
    if (disposed) throw new Error('CLIENT_DISPOSED');
    if (result.commandId!==command.commandId || typeof result.accepted!=='boolean') throw new Error('INVALID_ACK');
    if (result.accepted) {
      if (!validSnapshot(result)) throw new Error('INVALID_SNAPSHOT');
      if (isEntryCommand(command.type)) {
        if (!validToken(result.memberId) || !result.snapshot.members.some(m=>m.id===result.memberId)) throw new Error('INVALID_MEMBER');
        memberId=result.memberId;inviteCode=result.inviteCode??null;
      } else if (command.type==='room.invite') inviteCode=result.inviteCode??null;
      apply(result);
      if (command.type==='room.leave') {
        stopStream();snapshot=null;roomId=null;memberId=null;inviteCode=null;connection='idle';
      }
    }
    pending=null;
    try {persist();} catch {error='SESSION_STORAGE_FAILED';}
    if (saved || !sessionStore) error=result.accepted?null:result.error;
    if (!result.accepted && terminalErrors.has(result.error) && roomId) unavailable(result.error);
    if (roomId && connection!=='unavailable' && !snapshot) {
      await recoverSnapshot();
    } else if (snapshot && connection!=='unavailable' && result.seq>snapshot.seq) {
      try { await refresh(); } catch { if(connection!=='unavailable'){error='CONNECTION_LOST'; reconnect();} }
    }
    if (roomId && connection!=='unavailable' && connection!=='closed' &&
        snapshot && (isEntryCommand(command.type) || connection==='offline')) reconnect();
    return result;
  }
  async function perform(operation) {
    if (disposed || busy) throw new Error('CLIENT_BUSY');
    busy=true;error=null;emit();
    try { return await operation(); }
    catch (failure) {
      if (connection!=='unavailable') error=failure.message==='SESSION_STORAGE_FAILED'?'SESSION_STORAGE_FAILED':pending?'ACK_UNKNOWN':failure.httpError??'CONNECTION_LOST';
      throw failure;
    } finally {busy=false;emit();}
  }
  async function send(type,payload={},expectedSeq=snapshot?.seq) {
    if (pending) throw new Error('PENDING_COMMAND');
    const entry=isEntryCommand(type);
    if (entry ? !!roomId || connection==='unavailable' : !snapshot || connection!=='live' || expectedSeq!==snapshot.seq) throw new Error('NOT_SYNCHRONIZED');
    return perform(async()=>{
      await ensureGuest(type==='room.join'?payload.inviteCode:undefined);
      pending={protocol:PROTOCOL_VERSION,commandId:makeId(),type,payload:structuredClone(payload),
        ...(entry?{}:{roomId:snapshot.id,expectedSeq})};
      return transmit();
    });
  }
  async function retry() {
    if (!pending || connection==='unavailable') throw new Error('NO_RETRY');
    return perform(transmit);
  }
  function dispose() {
    disposed=true;stopStream();lifecycle.abort();listeners.clear();token=null;
  }
  return Object.freeze({view,subscribe,presence,onPresence,send,retry,targets,refresh,reconnect,resume,dispose});
}
