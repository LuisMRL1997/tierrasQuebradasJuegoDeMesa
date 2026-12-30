import {createServer} from 'node:http';
import {createRoomService} from '../js/multiplayer/room-service.mjs';
import {validToken} from '../js/multiplayer/room-protocol.mjs';
import {createGuestRegistry} from './guest-registry.mjs';
import {createDurableGuestRegistry} from './durable-guest-registry.mjs';
import {createRateLimiter,HttpError,readJson} from './request-limits.mjs';
import {createRoomEvents} from './room-events.mjs';
import {createDurableRoomService} from './durable-room-service.mjs';
import {createServerSecurity,DEFAULT_ORIGINS,requestUrl} from './server-security.mjs';
import {createServerTelemetry} from './server-telemetry.mjs';
import {createServerLifecycle} from './server-lifecycle.mjs';
import {createWriterLease} from './writer-lease.mjs';
import {createMemorySession} from './session-factory.mjs';

const DEFAULT_LIMITS = Object.freeze({
  maxRooms:32,maxReceipts:2000,maxGuests:128,maxStreams:64,maxStreamsPerGuest:4,
  requestsPerMinute:360,guestRequestsPerMinute:12,guestCommandsPerMinute:180,
  presencePerMinute:900,presenceRequestsPerMinute:1800,globalPresenceRequestsPerMinute:6000,maxConnections:128,globalRequestsPerMinute:1200,globalGuestRequestsPerMinute:24,bodyTimeoutMs:5000
});
const healthRoutes=new Set(['/health','/health/live','/health/ready']);
const presencePath = /^\/api\/v1\/rooms\/[A-Za-z0-9_-]+\/presence$/;
const roomRoute = /^\/api\/v1\/rooms\/([A-Za-z0-9_-]{1,128})(?:\/(targets|events|presence))?$/;

function json(res,status,body) {
  if (res.destroyed || res.writableEnded) return;
  if (status>=400 && res.req && !res.req.complete) res.setHeader('Connection','close');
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

function preflight(req,res,url) {
  const method = req.headers['access-control-request-method'];
  const headers = (req.headers['access-control-request-headers'] ?? '').split(',')
    .map(header=>header.trim().toLowerCase()).filter(Boolean);
  const validRoute=method==='POST'
    ? !url.search&&(['/api/v1/guests','/api/v1/commands'].includes(url.pathname)||
      roomRoute.exec(url.pathname)?.[2]==='presence')
    : method==='GET' && ((healthRoutes.has(url.pathname)&&!url.search)||roomRoute.test(url.pathname));
  if (!req.headers.origin || !validRoute || headers.some(header=>!['authorization','content-type'].includes(header))) {
    return reject(res,400,'INVALID_REQUEST');
  }
  res.writeHead(204,{
    'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':'Authorization, Content-Type',
    'Access-Control-Max-Age':'300'
  });
  res.end();
}

const isPose = body => body!==null && typeof body==='object' &&
  Object.keys(body).sort().join()==='moving,rotation,scenario,x,z' && typeof body.moving==='boolean' &&
  [body.x,body.z,body.rotation].every(value=>Number.isFinite(value)&&Math.abs(value)<=10000) && validToken(body.scenario);

const isInviteRequest = body => body!==null && typeof body==='object' &&
  Object.keys(body).length===1 && validToken(body.inviteCode);

export function createMultiplayerServer({
  now = Date.now, guestTtlMs = 12*60*60*1000, invitationTtlMs = 2*60*60*1000,
  allowedOrigins = DEFAULT_ORIGINS, limits = {}, roomOptions = {},
  heartbeatMs, roomPersistence, mode='local', trustedProxies=[], accessKey, renderEdge=false, railwayEdge=false, railwayDomain,
  telemetry=createServerTelemetry(), shutdownTimeoutMs=30000
} = {}) {
  const config = {...DEFAULT_LIMITS,...limits};
  for (const value of [...Object.values(config),guestTtlMs,invitationTtlMs]) {
    if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError('Límite de servidor inválido');
  }
  if (config.maxGuests>1024 || config.bodyTimeoutMs>10000)
    throw new RangeError('Límite de servidor inválido');
  const security=createServerSecurity({mode,allowedOrigins,trustedProxies,accessKey,renderEdge,railwayEdge,railwayDomain});
  if ((mode==='render'||mode==='railway')!==(roomPersistence?.leased===true))
    throw new TypeError('El perfil remoto exige registro con escritor exclusivo');
  if (roomPersistence?.leased && roomPersistence.guestRepository &&
      roomPersistence.guestRepository!==roomPersistence.repository)
    throw new TypeError('El despliegue exige un mismo escritor para salas e invitados');
  const origins=security.origins;
  const options = {...roomOptions,now,invitationTtlMs,
    maxRooms:config.maxRooms,maxReceipts:config.maxReceipts};
  const durable = roomPersistence && createDurableRoomService({
    repository:roomPersistence.repository,
    roomOptions:{...options,rulesVersion:roomPersistence.rulesVersion},
    maxPending:roomPersistence.maxPending,
    onUnavailable:persistenceUnavailable
  });
  const rooms = durable || createRoomService({createSession:createMemorySession(),...options});
  const guestOptions={now,ttlMs:guestTtlMs,maxGuests:config.maxGuests};
  const guestRepository=roomPersistence&&(roomPersistence.guestRepository??roomPersistence.repository);
  const durableGuests=guestRepository && createDurableGuestRegistry({
    ...guestOptions,repository:guestRepository,onUnavailable:persistenceUnavailable
  });
  const guests=durableGuests || createGuestRegistry(guestOptions);
  const persistenceReady=()=> (!lease||lease.ready())&&(!durable||durable.ready())&&(!durableGuests||durableGuests.ready());
  const limitGlobal = createRateLimiter({now,limit:config.globalRequestsPerMinute});
  const limitGlobalGuests = createRateLimiter({now,limit:config.globalGuestRequestsPerMinute});
  const limitIP = createRateLimiter({now,limit:config.requestsPerMinute});
  const limitGuestCreation = createRateLimiter({now,limit:config.guestRequestsPerMinute});
  const limitGuest = createRateLimiter({now,limit:config.guestCommandsPerMinute,maxKeys:config.maxGuests});
  const limitPresence = createRateLimiter({now,limit:config.presencePerMinute,maxKeys:config.maxGuests});
  // La posición en vivo llega sin parar: sus cupos no pueden dejar sin órdenes a quien comparte red.
  const limitPresenceIP = createRateLimiter({now,limit:config.presenceRequestsPerMinute});
  const limitGlobalPresence = createRateLimiter({now,limit:config.globalPresenceRequestsPerMinute});
  const events = createRoomEvents({rooms,now,maxStreams:config.maxStreams,
    maxStreamsPerGuest:config.maxStreamsPerGuest,heartbeatMs});

  const lease=roomPersistence?.leased?createWriterLease({repository:roomPersistence.repository,
    clock:roomPersistence.leaseClock,wallClock:roomPersistence.leaseWallClock,
    onUnavailable:()=>{telemetry.lifecycle('writer_lease_unavailable');persistenceUnavailable();},
    onAcquired:()=>telemetry.lifecycle('writer_lease_acquired'),
    onReleaseFailure:()=>telemetry.lifecycle('writer_lease_release_failed')
  }):undefined;

  function persistenceUnavailable() {
    telemetry.lifecycle('persistence_unavailable');
    events.close();
  }

  function withRoom(identity,method,args,complete) {
    const authorize = () => {
      if (!persistenceReady()) throw new HttpError(503,'PERSISTENCE_UNAVAILABLE');
      if (now()>=identity.expiresAt) throw new HttpError(401,'UNAUTHORIZED');
    };
    const confirmed=result=>{
      // El registro de identidades también puede quedar incierto durante el commit de sala.
      if (!persistenceReady()) throw new HttpError(503,'PERSISTENCE_UNAVAILABLE');
      return complete(result);
    };
    if (durable) return durable.run(method,args,confirmed,authorize);
    authorize();
    return confirmed(rooms[method](...args));
  }

  async function issueGuest(res,scope) {
    if (!persistenceReady()) return reject(res,503,'PERSISTENCE_UNAVAILABLE');
    const guest=await guests.issue(scope);
    if (!persistenceReady()) return reject(res,503,'PERSISTENCE_UNAVAILABLE');
    return guest ? json(res,201,{protocol:1,...guest}) : reject(res,503,'GUEST_CAPACITY');
  }

  async function handle(req,res) {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    if (!checkOrigin(req,res,origins)) return reject(res,403,'ORIGIN_FORBIDDEN');
    const ip=security.clientIP(req);
    if (security.secure) res.setHeader('Strict-Transport-Security','max-age=31536000');
    const livePosition=(req.method==='POST'||req.method==='OPTIONS') && presencePath.test(req.url);
    if (!(livePosition?limitPresenceIP:limitIP)(ip)) return rateLimited(res);
    const url=requestUrl(req);
    if (req.method==='GET' && healthRoutes.has(url.pathname) && !url.search) {
      if (url.pathname==='/health/live') return json(res,200,{ok:true,protocol:1});
      if (lifecycle.draining()) return json(res,503,{ok:false,protocol:1,error:'SERVER_DRAINING'});
      if (!persistenceReady()) return json(res,503,{ok:false,protocol:1,error:'PERSISTENCE_UNAVAILABLE'});
      return json(res,200,{ok:true,protocol:1});
    }
    if (lifecycle.draining()) return reject(res,503,'SERVER_DRAINING');
    if (!(livePosition?limitGlobalPresence:limitGlobal)('all')) return rateLimited(res);
    if (req.method==='OPTIONS') return preflight(req,res,url);
    if (!persistenceReady()) return reject(res,503,'PERSISTENCE_UNAVAILABLE');
    if (req.method==='POST' && url.pathname==='/api/v1/guests') {
      if (url.search) return reject(res,400,'INVALID_REQUEST');
      if (!limitGuestCreation(ip)||!limitGlobalGuests('all')) return rateLimited(res);
      const body=await readJson(req,undefined,config.bodyTimeoutMs);
      if (lifecycle.draining()) return reject(res,503,'SERVER_DRAINING');
      if (!isInviteRequest(body)) {
        security.authorizeGuest(body);
        return issueGuest(res);
      }
      // Sin clave global: un código vigente crea una identidad limitada a su sala.
      return withRoom({expiresAt:Infinity},'invitation',[body.inviteCode],result=>result.accepted
        ? issueGuest(res,result.roomId) : reject(res,403,result.error));
    }

    const route = roomRoute.exec(url.pathname);
    const commandRoute = url.pathname==='/api/v1/commands';
    if (!route && !commandRoute) return reject(res,404,'NOT_FOUND');
    const identity = guests.authenticate(req.headers.authorization);
    if (!identity) return reject(res,401,'UNAUTHORIZED');
    // El movimiento llega varias veces por segundo y tiene su propio cupo.
    const presence = req.method==='POST' && route?.[2]==='presence';
    if (!(presence?limitPresence:limitGuest)(identity.subject)) return rateLimited(res);

    if (commandRoute) {
      if (req.method!=='POST' || url.search) return reject(res,400,'INVALID_REQUEST');
      const body = await readJson(req,undefined,config.bodyTimeoutMs);
      if (lifecycle.draining()) return reject(res,503,'SERVER_DRAINING');
      // La credencial podría caducar mientras llega un cuerpo lento.
      if (now()>=identity.expiresAt) return reject(res,401,'UNAUTHORIZED');
      return withRoom(identity,'dispatch',[identity.subject,body,identity.scope],result=>{
        if (result.error==='ROOM_SCOPE') return reject(res,403,'ROOM_SCOPE');
        telemetry.commandResult(result.accepted,result.error==='ROOM_FAILED');
        const roomId = result.snapshot?.id ?? body?.roomId;
        if (validToken(roomId) && (result.accepted || result.error==='ROOM_FAILED')) events.publish(roomId);
        return json(res,200,result);
      });
    }

    const [,roomId,operation] = route;
    if (identity.scope && roomId!==identity.scope) return reject(res,403,'ROOM_SCOPE');
    if (presence) {
      if (url.search) return reject(res,400,'INVALID_REQUEST');
      const pose=await readJson(req,512,config.bodyTimeoutMs);
      if (!isPose(pose)) return reject(res,400,'INVALID_REQUEST');
      return withRoom(identity,'heroOf',[identity.subject,roomId],result=>{
        if (result.accepted) events.presence(roomId,{heroId:result.heroId,...pose});
        return json(res,200,result.accepted?{accepted:true}:result);
      });
    }
    if (req.method!=='GET' || operation==='presence') return reject(res,400,'INVALID_REQUEST');
    if (operation==='targets') {
      const pairs = [...url.searchParams];
      const actorId = url.searchParams.get('actorId');
      const action = url.searchParams.get('action');
      if (pairs.length!==2 || !validToken(actorId) || !validToken(action)) {
        return reject(res,400,'INVALID_REQUEST');
      }
      return withRoom(identity,'legalTargets',[identity.subject,roomId,actorId,action],result=>{
        if (result.error==='ROOM_FAILED') events.publish(roomId);
        return json(res,200,result);
      });
    }
    if (url.search) return reject(res,400,'INVALID_REQUEST');
    return withRoom(identity,'snapshot',[identity.subject,roomId],result=>{
      if (res.destroyed || res.writableEnded) return;
      if (operation==='events' && result.accepted) {
        if (!events.subscribe(identity,roomId,res)) return reject(res,503,'STREAM_CAPACITY');
        return;
      }
      return json(res,200,result);
    });
  }

  const server = createServer({
    maxHeaderSize:8192, headersTimeout:5000, requestTimeout:10000,
    connectionsCheckingInterval:1000, keepAliveTimeout:5000
  },(req,res)=>{
    // Una desconexión a medio cuerpo no debe propagar un error de socket
    // sin listener después de liberar los listeners del lector JSON.
    req.on('error',()=>{if (!res.destroyed) res.destroy();});
    res.setHeader('X-Request-Id',telemetry.observe(req,res));
    lifecycle.track(()=>handle(req,res)).catch(error=>{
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

  const lifecycle=createServerLifecycle({
    server,validateHost:security.validateHost,timeoutMs:shutdownTimeoutMs,telemetry,
    initialize:async()=>{
      if (lease) await lease.initialize();
      if (durable) await durable.initialize();
      if (durableGuests) await durableGuests.initialize();
      if (!persistenceReady()) throw new HttpError(503,'PERSISTENCE_UNAVAILABLE');
    },
    closeStreams:events.close,
    drainPersistence:async()=>{
      await durable?.drain();
      await durableGuests?.drain();
      await lease?.close();
    }
  });

  function operationalStatus() {
    return {ready:lifecycle.ready()&&persistenceReady(),draining:lifecycle.draining(),
      activeStreams:events.count(),pendingRooms:durable?.pendingCount()??0,
      pendingGuests:durableGuests?.pendingCount()??0};
  }

  return Object.freeze({listen:lifecycle.listen,close:lifecycle.close,operationalStatus});
}
