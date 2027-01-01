import {REMEMBERED_KEY, SESSION_KEY, readRoomSession} from './room-session.mjs';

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

// Un reinicio del servidor invalida la identidad guardada: conservarla repetiría el rechazo.
export function settleHost(storage, view, record) {
  if (['UNAUTHORIZED', 'TOKEN_EXPIRED', 'ACCESS_DENIED'].includes(view?.error)) forgetHost(storage);
  else if (view?.hasRoom) keepHost(storage, record);
}

// «Empezar otra sala»: deja la sala cerrada sin perder la identidad de anfitrión. La de un invitado
// solo vale para su sala y no se guarda.
export function leaveClosedRoom(tabStorage, deviceStorage, {remembered, owner, record}) {
  if (remembered) deviceStorage?.removeItem(REMEMBERED_KEY);
  tabStorage?.removeItem(SESSION_KEY);
  if (owner) keepHost(tabStorage, record);
}

// «Nueva campaña» tras la derrota: se deja la sala solo en este navegador. No se cierra,
// para que quien se reconecte siga viendo el resumen.
export function leaveFinishedRoom(tabStorage, deviceStorage, {roomId, owner, protocol}) {
  const record = readRoomSession(tabStorage, SESSION_KEY, protocol);
  // El asiento guardado puede ser ya de otra sala, con la misma identidad de anfitrión.
  if (!record || record.roomId !== roomId) return;
  const saved = readRoomSession(deviceStorage, REMEMBERED_KEY, protocol);
  const remembered = saved?.roomId === roomId && saved.token === record.token;
  leaveClosedRoom(tabStorage, deviceStorage, {remembered, owner, record});
}

// «Olvidar sesión»: el asiento de la pestaña, su copia recordada y la identidad de anfitrión.
export function forgetSession(tabStorage, deviceStorage, {remembered}) {
  if (remembered) deviceStorage?.removeItem(REMEMBERED_KEY);
  tabStorage?.removeItem(SESSION_KEY);
  forgetHost(tabStorage);
}
