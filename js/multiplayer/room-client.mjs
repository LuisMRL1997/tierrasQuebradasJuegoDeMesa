import {readRoomEvents} from './room-event-stream.mjs';
import {PROTOCOL_VERSION, isEntryCommand, validToken} from './room-protocol.mjs';

export function normalizeServerUrl(value, pageProtocol = '') {
  const url = new URL(value.trim());
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname!=='/' || url.search || url.hash) throw new Error('Introduce solo el origen del servidor (http o https).');
  if (pageProtocol==='https:' && url.protocol!=='https:') throw new Error('Una página HTTPS necesita un servidor HTTPS.');
  return url.origin;
}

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
  makeId = secureId, retryDelay=1000
}) {
  const base = normalizeServerUrl(baseUrl);
  const lifecycle = new AbortController();
  const listeners = new Set();
  let token, memberId=null, inviteCode=null, snapshot=null;
  let connection='idle', error=null, busy=false, pending=null, disposed=false;
  let stream=null, timer=null, attempts=0;

  const view = () => ({snapshot:structuredClone(snapshot),memberId,inviteCode,connection,error,busy,pending:!!pending});
  const emit = () => { if (!disposed) for (const listener of listeners) listener(view()); };
  function subscribe(listener) {
    listeners.add(listener);
    listener(view());
    return () => listeners.delete(listener);
  }
  function apply(data) {
    if (!validSnapshot(data)) throw new Error('INVALID_SNAPSHOT');
    if (snapshot && data.snapshot.id!==snapshot.id) throw new Error('INVALID_ROOM');
    if (!snapshot || data.seq>snapshot.seq) snapshot=structuredClone(data.snapshot);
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
      if (response.status===401 || response.status===403) unavailable(code);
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
    stopStream(); connection='unavailable'; error=code; emit();
  }
  const route=()=>'/api/v1/rooms/'+encodeURIComponent(snapshot.id);
  async function refresh() {
    if (!snapshot) throw new Error('NO_ROOM');
    const roomId=snapshot.id;
    const data=await json(route());
    if (snapshot?.id!==roomId || disposed) return data;
    if (data.accepted) apply(data);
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
  function reconnect() {
    if (disposed || !snapshot || ['closed','unavailable'].includes(connection)) return;
    stopStream(); attempts=0;
    void connect();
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
  async function ensureGuest() {
    if (token) return;
    const guest=await json('/api/v1/guests',{});
    if (guest.protocol!==PROTOCOL_VERSION || typeof guest.token!=='string' || !guest.token) throw new Error('INVALID_GUEST');
    token=guest.token;
  }
  async function transmit() {
    const command=pending;
    const result=await json('/api/v1/commands',command);
    if (result.commandId!==command.commandId || typeof result.accepted!=='boolean') throw new Error('INVALID_ACK');
    if (result.accepted) {
      if (!validSnapshot(result)) throw new Error('INVALID_SNAPSHOT');
      if (isEntryCommand(command.type)) {
        if (!validToken(result.memberId)) throw new Error('INVALID_MEMBER');
        memberId=result.memberId;inviteCode=result.inviteCode??null;
      }
      apply(result);
      if (command.type==='room.leave') {
        stopStream();snapshot=null;memberId=null;inviteCode=null;connection='idle';
      } else if (isEntryCommand(command.type)) reconnect();
    }
    pending=null;
    error=result.accepted?null:result.error;
    if (!result.accepted && terminalErrors.has(result.error) && snapshot) unavailable(result.error);
    if (snapshot && connection!=='unavailable' && result.seq>snapshot.seq) {
      try { await refresh(); } catch { if(connection!=='unavailable'){error='CONNECTION_LOST'; reconnect();} }
    }
    return result;
  }
  async function perform(operation) {
    if (disposed || busy) throw new Error('CLIENT_BUSY');
    busy=true;error=null;emit();
    try { return await operation(); }
    catch (failure) {
      if (connection!=='unavailable') error=pending?'ACK_UNKNOWN':failure.httpError??'CONNECTION_LOST';
      throw failure;
    } finally {busy=false;emit();}
  }
  async function send(type,payload={},expectedSeq=snapshot?.seq) {
    if (pending) throw new Error('PENDING_COMMAND');
    const entry=isEntryCommand(type);
    if (entry ? !!snapshot : !snapshot || connection!=='live' || expectedSeq!==snapshot.seq) throw new Error('NOT_SYNCHRONIZED');
    return perform(async()=>{
      await ensureGuest();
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
  return Object.freeze({view,subscribe,send,retry,targets,refresh,reconnect,dispose});
}
