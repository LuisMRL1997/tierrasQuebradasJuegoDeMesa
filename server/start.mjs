import {createMultiplayerServer} from './multiplayer-server.mjs';
import {roomPersistenceFromEnv} from './room-persistence-config.mjs';
import {securityFromEnv} from './server-security.mjs';

const port = Number(process.env.TQ_SERVER_PORT ?? 8080);
const host = process.env.TQ_SERVER_HOST || '127.0.0.1';
const security=securityFromEnv();
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('TQ_SERVER_PORT debe ser un puerto entre 1 y 65535');
}
const guestTtlMs=Number(process.env.TQ_GUEST_TTL_MS ?? 12*60*60*1000);
if (!Number.isSafeInteger(guestTtlMs)||guestTtlMs<60000||guestTtlMs>30*86400000)
  throw new Error('TQ_GUEST_TTL_MS debe estar entre un minuto y 30 días');
const roomPersistence=roomPersistenceFromEnv();
if (security.mode==='private'&&!roomPersistence)
  throw new Error('El despliegue privado requiere persistencia Supabase');
const app = createMultiplayerServer({...security,guestTtlMs,roomPersistence});
try {
  const address = await app.listen({port,host});
  console.log('Tierras Quebradas: servidor multijugador en http://'+address.address+':'+address.port);
} catch (error) {
  await app.close();
  throw error;
}

for (const signal of ['SIGINT','SIGTERM']) {
  process.once(signal,async()=>{
    await app.close();
  });
}
