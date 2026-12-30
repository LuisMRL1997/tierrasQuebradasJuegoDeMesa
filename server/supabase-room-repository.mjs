const MAX_BYTES=8*1024*1024;
const storePattern=/^[a-zA-Z0-9_-]{1,80}$/;
const persistError=()=>new Error('Almacenamiento de salas Supabase no disponible');

function serverUrl(raw) {
  const url=new URL(raw);
  if (url.username || url.password || url.pathname!=='/' || url.search || url.hash ||
    (url.protocol!=='https:' &&
      !(url.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname))))
    throw new TypeError('SUPABASE_URL debe ser un origen HTTPS o HTTP local');
  return url.origin;
}

// Las claves secret nuevas van exclusivamente en apikey. El JWT service_role
// heredado se admite explícitamente para las instancias locales de Supabase.
function keyHeaders(secretKey,serviceRoleKey) {
  if (secretKey && !serviceRoleKey && /^sb_secret_[A-Za-z0-9_-]+$/.test(secretKey) &&
    !secretKey.includes('REPLACE')) return {apikey:secretKey};
  if (!secretKey && typeof serviceRoleKey==='string') {
    try {
      const parts=serviceRoleKey.split('.');
      if (parts.length===3 && parts.every(part=>/^[A-Za-z0-9_-]+$/.test(part)) &&
        JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8')).role==='service_role')
        return {apikey:serviceRoleKey,Authorization:'Bearer '+serviceRoleKey};
    } catch { /* No incluir la credencial en el error. */ }
  }
  throw new TypeError('Configure una única clave privada de servidor Supabase');
}

async function readBoundedJson(response) {
  if (!response.ok || !response.body) throw persistError();
  const reader=response.body.getReader();
  const chunks=[];
  let size=0;
  try {
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>MAX_BYTES+4096) throw persistError();
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally {
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}

export function createSupabaseRoomRepository({
  url,secretKey,serviceRoleKey,storeId='default',timeoutMs=8000,
  fetch:request=globalThis.fetch
}={}) {
  const base=serverUrl(url)+'/rest/v1/rpc/';
  const headers={...keyHeaders(secretKey,serviceRoleKey),'Content-Type':'application/json'};
  if (!storePattern.test(storeId) || typeof storeId!=='string' ||
    !Number.isSafeInteger(timeoutMs) || timeoutMs<1 || timeoutMs>30000 ||
    typeof request!=='function') throw new TypeError('Configuración de persistencia inválida');

  async function rpc(name,body) {
    try {
      const payload=JSON.stringify(body);
      if (Buffer.byteLength(payload)>MAX_BYTES+4096) throw persistError();
      const response=await request(base+name,{
        method:'POST',headers,body:payload,redirect:'error',cache:'no-store',
        signal:AbortSignal.timeout(timeoutMs)
      });
      return await readBoundedJson(response);
    } catch {
      // Nunca devolver el cuerpo del error, URL con credenciales, o claves.
      throw persistError();
    }
  }

  async function load() {
    const row=await rpc('tq_load_room_registry',{p_store_id:storeId});
    if (!row || !Number.isSafeInteger(row.revision) || row.revision<0 ||
      (row.revision===0 ? row.checkpoint!==null : !row.checkpoint))
      throw persistError();
    return row;
  }

  async function commit(expectedRevision,checkpoint) {
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision<0 ||
      expectedRevision>=Number.MAX_SAFE_INTEGER || !checkpoint ||
      Buffer.byteLength(JSON.stringify(checkpoint))>MAX_BYTES) throw persistError();
    const result=await rpc('tq_commit_room_registry',{
      p_store_id:storeId,p_expected_revision:expectedRevision,p_checkpoint:checkpoint
    });
    if (typeof result!=='boolean') throw persistError();
    return result;
  }

  async function loadGuests() {
    return rpc('tq_load_guest_registry',{p_store_id:storeId});
  }
  async function commitGuests(expectedRevision,checkpoint) {
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision<0 ||
      expectedRevision>=Number.MAX_SAFE_INTEGER || !Array.isArray(checkpoint) ||
      checkpoint.length>1024 || Buffer.byteLength(JSON.stringify(checkpoint))>262144) throw persistError();
    const result=await rpc('tq_commit_guest_registry',{
      p_store_id:storeId,p_expected_revision:expectedRevision,p_checkpoint:checkpoint
    });
    if (typeof result!=='boolean') throw persistError();
    return result;
  }

  return Object.freeze({load,commit,loadGuests,commitGuests});
}
