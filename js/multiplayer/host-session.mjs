import {REMEMBERED_KEY, SESSION_KEY} from './room-session.mjs';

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

const SETTLED = ['idle', 'live', 'offline', 'unavailable', 'closed'];
const settled = client => new Promise(resolve => {
  let done = false;
  let stop = null;
  stop = client.subscribe(view => {
    if (done || !SETTLED.includes(view.connection)) return;
    done = true;
    stop?.();
    resolve(view);
  });
  if (done) stop();
});

// Antes de empezar de cero, el anfitrión cierra su sala para no dejarla sin dueño.
// released: la credencial ya se puede olvidar.
export async function releaseRoom(client, record) {
  try {
    await client.resume(record);
    if (client.view().pending) await client.retry();
    const view = await settled(client);
    const { snapshot, connection, memberId } = view;
    if (!snapshot) return { released: connection !== 'offline', owner: false };
    const owner = snapshot.ownerMemberId === memberId;
    if (!owner || snapshot.status === 'closed' || connection === 'unavailable') return { released: true, owner };
    if (connection !== 'live') return { released: false, owner };
    return { released: (await client.send('room.close')).accepted, owner };
  } catch {
    return { released: false, owner: false };
  }
}

// «Olvidar sesión»: el asiento de la pestaña, su copia recordada y la identidad de anfitrión.
export function forgetSession(tabStorage, deviceStorage, {remembered}) {
  if (remembered) deviceStorage?.removeItem(REMEMBERED_KEY);
  tabStorage?.removeItem(SESSION_KEY);
  forgetHost(tabStorage);
}
