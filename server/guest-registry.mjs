import {createHash, randomBytes, randomUUID} from 'node:crypto';

const MAX_PER_ROOM = 12;
const digest = token => createHash('sha256').update(token).digest('hex');

// El token es una credencial bearer; el identificador de dominio nunca viene
// del cliente. El registro conserva solo la huella de la credencial.
export function createGuestRegistry({now = Date.now, ttlMs, maxGuests, records=[]}) {
  const identities = new Map();
  const subjects=new Set(), hashes=new Set();
  if (!Array.isArray(records) || records.length>1024) throw new Error('Registro de invitados inválido');
  for (const record of records) {
    const {hash,subject,expiresAt,scope}=record??{};
    if (Object.keys(record??{}).length!==(scope===undefined?3:4) ||
        (scope!==undefined && !/^[A-Za-z0-9_-]{1,128}$/.test(scope)) || typeof hash!=='string' || !/^[0-9a-f]{64}$/.test(hash) ||
        typeof subject!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(subject) ||
        !Number.isSafeInteger(expiresAt) || expiresAt<=0 || hashes.has(hash)||subjects.has(subject))
      throw new Error('Registro de invitados inválido');
    subjects.add(subject);hashes.add(hash);
    if (expiresAt>now()) identities.set(hash,{subject,expiresAt,...(scope!==undefined&&{scope})});
  }
  if (identities.size>maxGuests) throw new Error('Capacidad de invitados incompatible');
  const checkpoint=()=>[...identities].filter(([,guest])=>guest.expiresAt>now())
    .map(([hash,guest])=>({hash,...guest}));

  // Con scope, la identidad solo vale para esa sala.
  function issue(scope) {
    const time = now();
    for (const [hash, guest] of identities) {
      if (time >= guest.expiresAt) identities.delete(hash);
    }
    if (identities.size >= maxGuests) return null;
    if (scope !== undefined && [...identities.values()].filter(guest=>guest.scope===scope).length >= MAX_PER_ROOM)
      return null;
    const token = randomBytes(32).toString('base64url');
    const expiresAt = time + ttlMs;
    identities.set(digest(token), {subject:randomUUID(), expiresAt, ...(scope!==undefined&&{scope})});
    return {token,expiresAt};
  }

  function authenticate(header) {
    if (typeof header !== 'string') return null;
    const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(header);
    if (!match) return null;
    const hash = digest(match[1]);
    const guest = identities.get(hash);
    if (!guest) return null;
    if (now() >= guest.expiresAt) {
      identities.delete(hash);
      return null;
    }
    return guest;
  }

  return Object.freeze({issue,authenticate,checkpoint});
}
