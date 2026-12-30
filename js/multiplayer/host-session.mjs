// Identidad del anfitrión en esta pestaña: evita volver a pedir la clave mientras siga vigente.
const KEY = 'tq:online:host:v1';

export function hostSession(storage, baseUrl, now = Date.now()) {
  try {
    const host = JSON.parse(storage.getItem(KEY));
    if (host?.baseUrl !== baseUrl || !(host.expiresAt > now)) return null;
    return { version: 1, baseUrl, token: host.token, expiresAt: host.expiresAt,
      roomId: null, memberId: null, inviteCode: null, pending: null };
  } catch {
    return null;
  }
}

export function keepHost(storage, record) {
  if (!record) return;
  const { baseUrl, token, expiresAt } = record;
  try { storage.setItem(KEY, JSON.stringify({ baseUrl, token, expiresAt })); } catch { /* se pedirá la clave */ }
}

export function forgetHost(storage) {
  try { storage.removeItem(KEY); } catch { /* sin almacenamiento no hay nada guardado */ }
}
