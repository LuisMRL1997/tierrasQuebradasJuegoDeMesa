import {createMultiplayerServer} from './multiplayer-server.mjs';

const port = Number(process.env.TQ_SERVER_PORT ?? 8080);
const host = process.env.TQ_SERVER_HOST || '127.0.0.1';
const origins = process.env.TQ_ALLOWED_ORIGINS;
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('TQ_SERVER_PORT debe ser un puerto entre 1 y 65535');
}
const options = origins ? {allowedOrigins:origins.split(',').map(origin=>origin.trim()).filter(Boolean)} : {};
const app = createMultiplayerServer(options);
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
