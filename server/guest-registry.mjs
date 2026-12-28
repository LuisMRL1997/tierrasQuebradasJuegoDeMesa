import {createHash, randomBytes, randomUUID} from 'node:crypto';

const digest = token => createHash('sha256').update(token).digest('hex');

// El token es una credencial bearer; el identificador de dominio nunca viene
// del cliente. El registro conserva solo la huella de la credencial.
export function createGuestRegistry({now = Date.now, ttlMs, maxGuests}) {
  const identities = new Map();

  function issue() {
    const time = now();
    for (const [hash, guest] of identities) {
      if (time >= guest.expiresAt) identities.delete(hash);
    }
    if (identities.size >= maxGuests) return null;
    const token = randomBytes(32).toString('base64url');
    const expiresAt = time + ttlMs;
    identities.set(digest(token), {subject:randomUUID(), expiresAt});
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

  return Object.freeze({issue,authenticate});
}
