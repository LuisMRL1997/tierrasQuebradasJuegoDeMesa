import { randomBytes, randomUUID } from 'node:crypto';
import { createMultiplayerServer } from '../../server/multiplayer-server.mjs';
import { scenarioHero } from './scenario-state.mjs';

export async function prepareScenarioRoom(origin) {
  const page = new URL(origin);
  if (page.protocol !== 'http:' || page.hostname !== '127.0.0.1' || page.origin !== origin || !page.port) {
    throw new Error('El escenario cooperativo solo admite un origen loopback temporal.');
  }
  const accessKey = randomBytes(32).toString('base64url');
  const app = createMultiplayerServer({
    allowedOrigins: [origin],
    accessKey,
    roomOptions: { makeSeed: () => 'tq-dev-room' }
  });
  const address = await app.listen({ port: 0 });
  const baseUrl = 'http://127.0.0.1:' + address.port;
  async function post(path, body, token) {
    const response = await fetch(baseUrl + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
    const data = await response.json();
    if (!response.ok || data.accepted === false) throw new Error(path + ': ' + (data.error ?? response.status));
    return data;
  }
  try {
    let roomId, seq, inviteCode;
    const records = [];
    async function send(record, type, payload = {}, entry = false) {
      const result = await post('/api/v1/commands', {
        protocol: 1, commandId: randomUUID(), type, payload,
        ...(!entry && { roomId, expectedSeq: seq })
      }, record.token);
      roomId = result.snapshot.id;
      seq = result.seq;
      return result;
    }
    const classes = ['barbaro', 'conjurador', 'arcanista', 'evocador'];
    for (const [index, cls] of classes.entries()) {
      const credential = await post('/api/v1/guests', index === 0 ? { accessKey } : { inviteCode });
      const name = 'Prueba ' + (index + 1);
      const record = { version: 1, baseUrl, token: credential.token, expiresAt: credential.expiresAt, pending: null };
      const entry = index === 0
        ? await send(record, 'room.createCampaign', { name }, true)
        : await send(record, 'room.join', { name, inviteCode }, true);
      if (index === 0) inviteCode = entry.inviteCode;
      Object.assign(record, { roomId, memberId: entry.memberId, inviteCode: index === 0 ? inviteCode : null });
      records.push(record);
      await send(record, 'party.setHero', { hero: scenarioHero(cls, name) });
      await send(record, 'room.ready', { ready: true });
    }
    const { snapshot } = await send(records[0], 'room.start');
    if (snapshot.status !== 'active' || snapshot.game?.party?.length !== 4) {
      throw new Error('La campaña de prueba no contiene cuatro héroes activos.');
    }
    return { records, snapshot, close: () => app.close() };
  } catch (error) {
    await app.close();
    throw error;
  }
}
