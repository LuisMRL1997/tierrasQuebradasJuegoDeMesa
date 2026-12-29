import {createServer} from 'node:http';
import {createRoomService} from '../js/multiplayer/room-service.mjs';
import {validToken} from '../js/multiplayer/room-protocol.mjs';
import {createGuestRegistry} from './guest-registry.mjs';
import {createRateLimiter,HttpError,readJson} from './request-limits.mjs';
import {createRoomEvents} from './room-events.mjs';

const DEFAULT_LIMITS = Object.freeze({
  maxRooms:32,maxReceipts:2000,maxGuests:128,maxStreams:64,maxStreamsPerGuest:4,
  requestsPerMinute:360,guestRequestsPerMinute:12,guestCommandsPerMinute:180,
  maxConnections:128
});
const DEFAULT_ORIGINS = ['http://127.0.0.1:8000','http://localhost:8000'];
const roomRoute = /^\/api\/v1\/rooms\/([A-Za-z0-9_-]{1,128})(?:\/(targets|events))?$/;

function json(res,status,body) {
  if (res.destroyed || res.writableEnded) return;
  const data = JSON.stringify(body);
  res.writeHead(status,{
    'Content-Type':'application/json; charset=utf-8',
    'Content-Length':Buffer.byteLength(data)
  });
  res.end(data);
}

function reject(res,status,error) {
  json(res,status,{accepted:false,error});
}

function rateLimited(res) {
  res.setHeader('Retry-After','60');
  reject(res,429,'RATE_LIMIT');
}

function checkOrigin(req,res,origins) {
  const origin = req.headers.origin;
  if (origin === undefined) return true;
  res.setHeader('Vary','Origin');
  if (!origins.has(origin)) return false;
  res.setHeader('Access-Control-Allow-Origin',origin);
  return true;
}

function preflight(req,res) {
  const method = req.headers['access-control-request-method'];
  const headers = (req.headers['access-control-request-headers'] ?? '').split(',')
    .map(header=>header.trim().toLowerCase()).filter(Boolean);
  if (!['GET','POST'].includes(method) || headers.some(header=>!['authorization','content-type'].includes(header))) {
    return reject(res,400,'INVALID_REQUEST');
  }
  res.writeHead(204,{
    'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':'Authorization, Content-Type',
    'Access-Control-Max-Age':'300'
  });
  res.end();
}

export function createMultiplayerServer({
  now = Date.now, guestTtlMs = 12*60*60*1000, invitationTtlMs = 15*60*1000,
  allowedOrigins = DEFAULT_ORIGINS, limits = {}, roomOptions = {},
  heartbeatMs
} = {}) {
  const config = {...DEFAULT_LIMITS,...limits};
  for (const value of [...Object.values(config),guestTtlMs,invitationTtlMs]) {
    if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError('Límite de servidor inválido');
  }
  const origins = new Set(allowedOrigins);
  const rooms = createRoomService({...roomOptions,now,invitationTtlMs,
    maxRooms:config.maxRooms,maxReceipts:config.maxReceipts});
  const guests = createGuestRegistry({now,ttlMs:guestTtlMs,maxGuests:config.maxGuests});
  const limitIP = createRateLimiter({now,limit:config.requestsPerMinute});
  const limitGuestCreation = createRateLimiter({now,limit:config.guestRequestsPerMinute});
  const limitGuest = createRateLimiter({now,limit:config.guestCommandsPerMinute,maxKeys:config.maxGuests});
  const events = createRoomEvents({rooms,now,maxStreams:config.maxStreams,
    maxStreamsPerGuest:config.maxStreamsPerGuest,heartbeatMs});

  async function handle(req,res) {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    if (!checkOrigin(req,res,origins)) return reject(res,403,'ORIGIN_FORBIDDEN');
    // No confiar en X-Forwarded-For proporcionado por clientes.
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!limitIP(ip)) return rateLimited(res);
    const url = new URL(req.url,'http://localhost');
    if (req.method==='OPTIONS') return preflight(req,res);
    if (req.method==='GET' && url.pathname==='/health' && !url.search) {
      return json(res,200,{ok:true,protocol:1});
    }
    if (req.method==='POST' && url.pathname==='/api/v1/guests') {
      if (url.search) return reject(res,400,'INVALID_REQUEST');
      if (!limitGuestCreation(ip)) return rateLimited(res);
      const body = await readJson(req);
      if (!body || Array.isArray(body) || typeof body!=='object' || Object.keys(body).length) {
        return reject(res,400,'INVALID_REQUEST');
      }
      const guest = guests.issue();
      return guest ? json(res,201,{protocol:1,...guest}) : reject(res,503,'GUEST_CAPACITY');
    }

    const route = roomRoute.exec(url.pathname);
    const commandRoute = url.pathname==='/api/v1/commands';
    if (!route && !commandRoute) return reject(res,404,'NOT_FOUND');
    const identity = guests.authenticate(req.headers.authorization);
    if (!identity) return reject(res,401,'UNAUTHORIZED');
    if (!limitGuest(identity.subject)) return rateLimited(res);

    if (commandRoute) {
      if (req.method!=='POST' || url.search) return reject(res,400,'INVALID_REQUEST');
      const body = await readJson(req);
      // La credencial podría caducar mientras llega un cuerpo lento.
      if (now()>=identity.expiresAt) return reject(res,401,'UNAUTHORIZED');
      const result = rooms.dispatch(identity.subject,body);
      const roomId = result.snapshot?.id ?? body?.roomId;
      if (validToken(roomId) && (result.accepted || result.error==='ROOM_FAILED')) events.publish(roomId);
      return json(res,200,result);
    }

    const [,roomId,operation] = route;
    if (req.method!=='GET') return reject(res,400,'INVALID_REQUEST');
    if (operation==='targets') {
      const pairs = [...url.searchParams];
      const actorId = url.searchParams.get('actorId');
      const action = url.searchParams.get('action');
      if (pairs.length!==2 || !validToken(actorId) || !validToken(action)) {
        return reject(res,400,'INVALID_REQUEST');
      }
      const result = rooms.legalTargets(identity.subject,roomId,actorId,action);
      if (result.error==='ROOM_FAILED') events.publish(roomId);
      return json(res,200,result);
    }
    if (url.search) return reject(res,400,'INVALID_REQUEST');
    const result = rooms.snapshot(identity.subject,roomId);
    if (operation==='events' && result.accepted) {
      if (!events.subscribe(identity,roomId,res)) return reject(res,503,'STREAM_CAPACITY');
      return;
    }
    return json(res,200,result);
  }

  const server = createServer({
    maxHeaderSize:8192, headersTimeout:5000, requestTimeout:10000,
    connectionsCheckingInterval:1000, keepAliveTimeout:5000
  },(req,res)=>{
    // Una desconexión a medio cuerpo no debe propagar un error de socket
    // sin listener después de liberar los listeners del lector JSON.
    req.on('error',()=>{if (!res.destroyed) res.destroy();});
    handle(req,res).catch(error=>{
      if (res.headersSent) { res.destroy(); return; }
      // Cierra la conexión si el cuerpo es ilegible o supera sus límites.
      if (error instanceof HttpError) {
        res.setHeader('Connection','close');
        reject(res,error.status,error.code);
      } else {
        res.setHeader('Connection','close');
        reject(res,500,'INTERNAL_ERROR');
      }
    });
  });
  server.maxConnections = config.maxConnections;
  server.on('close',events.close);

  function listen({port=8080,host='127.0.0.1'}={}) {
    return new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.listen({port,host},()=>{
        server.off('error',reject);
        resolve(server.address());
      });
    });
  }

  function close() {
    events.close();
    if (!server.listening) return Promise.resolve();
    return new Promise((resolve,reject)=>{
      server.close(error=>error?reject(error):resolve());
      server.closeAllConnections();
    });
  }

  return Object.freeze({listen,close});
}
