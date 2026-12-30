import {createHash,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
import {HttpError} from './request-limits.mjs';

export const DEFAULT_ORIGINS=['http://127.0.0.1:8000','http://localhost:8000'];
const accessPattern=/^[A-Za-z0-9_-]{32,128}$/;
const modes=new Set(['local','lan','private','render','railway']);
const hash=value=>createHash('sha256').update(value).digest();

// Node puede representar una IPv4 como IPv6 mapeada; normalizar esa forma.
export function normalizeIP(value) {
  if (typeof value!=='string') return null;
  const mapped=/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(value);
  if (mapped && isIP(mapped[1])===4) return mapped[1];
  if (!isIP(value) || value.includes('%')) return null;
  if (isIP(value)===4) return value;
  const canonical=new URL('http://['+value+']/').hostname.slice(1,-1);
  const hexMapped=/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(canonical);
  if (!hexMapped) return canonical;
  const high=parseInt(hexMapped[1],16);
  const low=parseInt(hexMapped[2],16);
  return [high>>8,high&255,low>>8,low&255].join('.');
}
const isLoopback=value=>value==='localhost'||value==='127.0.0.1'||value==='::1';

function originList(values,secure) {
  if (!Array.isArray(values)||!values.length||values.length>32) throw new TypeError('Lista de orígenes inválida');
  for(const value of values) {
    let url;
    try {url=new URL(value);} catch {throw new TypeError('Origen de frontend inválido');}
    if (typeof value!=='string'||value!==url.origin||url.username||url.password||
        !['http:','https:'].includes(url.protocol)||(secure&&url.protocol!=='https:'))
      throw new TypeError('Origen de frontend inválido');
  }
  return new Set(values);
}

export function securityFromEnv(env=process.env) {
  const split=value=>typeof value==='string'?value.split(',').map(part=>part.trim()):undefined;
  return {
    mode:env.TQ_SERVER_MODE??'local',
    allowedOrigins:split(env.TQ_ALLOWED_ORIGINS)??DEFAULT_ORIGINS,
    trustedProxies:env.TQ_TRUSTED_PROXIES?split(env.TQ_TRUSTED_PROXIES):[],
    accessKey:env.TQ_SERVER_ACCESS_KEY||undefined
  };
}

export function createServerSecurity({mode='local',allowedOrigins=DEFAULT_ORIGINS,
  trustedProxies=[],accessKey,renderEdge=false,railwayEdge=false,railwayDomain}={}) {
  if (!modes.has(mode)) throw new TypeError('TQ_SERVER_MODE debe ser local, lan, private, render o railway');
  const secure=mode==='private'||mode==='render'||mode==='railway';
  if ((mode==='render')!==renderEdge) throw new TypeError('Frontera Render no validada');
  if ((mode==='railway')!==railwayEdge||
      (railwayEdge&&(typeof railwayDomain!=='string'||!/^[a-z0-9][a-z0-9-]*\.up\.railway\.app$/.test(railwayDomain))))
    throw new TypeError('Frontera Railway no validada');
  const origins=originList(allowedOrigins,secure);
  if (!Array.isArray(trustedProxies)||trustedProxies.length>32||
      trustedProxies.some(value=>!normalizeIP(value))||(mode!=='private'&&trustedProxies.length))
    throw new TypeError('Lista de proxies explícitos inválida');
  if (mode==='private'&&!trustedProxies.length) throw new TypeError('Modo privado requiere un proxy HTTPS de confianza');
  if ((secure||accessKey!==undefined) && (typeof accessKey!=='string'||!accessPattern.test(accessKey)))
    throw new TypeError('Configure una clave de acceso aleatoria de 32 a 128 caracteres');
  if (mode==='lan'&&accessKey!==undefined) throw new TypeError('No enviar la clave privada por HTTP de LAN');
  const expected=accessKey===undefined?null:hash(accessKey);
  const proxies=new Set(trustedProxies.map(normalizeIP));

  function validateHost(host) {
    if (typeof host!=='string'||(!isLoopback(host)&&!normalizeIP(host)))
      throw new TypeError('Dirección de escucha inválida');
    if ((mode==='render'||mode==='railway')&&host!=='0.0.0.0')
      throw new TypeError('El proveedor requiere escucha 0.0.0.0');
    if (mode==='local'&&!isLoopback(host))
      throw new TypeError('Modo local solo escucha en loopback; configure LAN o privado explícitamente');
    if (mode==='lan'&&!isLoopback(host)&&!(/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host)))
      throw new TypeError('LAN requiere una IPv4 privada concreta');
  }

  function clientIP(req) {
    // Render Free no admite ingreso privado al puerto y redirige HTTP a HTTPS.
    // No confiar siquiera en una supuesta cabecera real: cuota común conservadora.
    if (mode==='render') return 'render-edge';
    if (mode==='railway') {
      // La comprobación de salud interna no lleva TLS ni credenciales de juego.
      if (req.headers.host==='healthcheck.railway.app'&&req.method==='GET'&&req.url==='/health/ready')
        return 'railway-edge';
      const publicHost=req.headers['x-forwarded-host']??req.headers.host;
      const validHost=publicHost===railwayDomain||publicHost===railwayDomain+':443';
      if (!validHost||req.headers['x-forwarded-proto']!=='https')
        throw new HttpError(403,'HTTPS_REQUIRED');
      // En el entorno aislado solo el edge expone el puerto a Internet.
      // No usamos IPs reenviadas (ni X-Real-IP), incluso si las aporta el edge.
      return 'railway-edge';
    }
    const peer=normalizeIP(req.socket.remoteAddress);
    if (!secure) return peer??'unknown'; // jamás usar cabeceras enviadas directamente
    if (!proxies.has(peer)||req.headers['x-forwarded-proto']!=='https')
      throw new HttpError(403,'HTTPS_REQUIRED');
    // El proxy de un solo salto debe sobrescribir (no añadir) ambas cabeceras.
    const forwarded=normalizeIP(req.headers['x-forwarded-for']);
    if (!forwarded) throw new HttpError(403,'INVALID_PROXY');
    return forwarded;
  }

  function authorizeGuest(body) {
    if (!body||Array.isArray(body)||typeof body!=='object') throw new HttpError(400,'INVALID_REQUEST');
    const keys=Object.keys(body);
    if (keys.some(key=>key!=='accessKey')||keys.length>1) throw new HttpError(400,'INVALID_REQUEST');
    if (!expected) {
      if(keys.length) throw new HttpError(400,'INVALID_REQUEST');
      return;
    }
    const value=body.accessKey;
    if (typeof value!=='string'||!accessPattern.test(value)||!timingSafeEqual(hash(value),expected))
      throw new HttpError(403,'ACCESS_DENIED');
  }

  return Object.freeze({mode,secure,origins,validateHost,clientIP,authorizeGuest});
}

export function requestUrl(req) {
  const raw=req.url;
  if (typeof raw!=='string'||raw.length>2048||!raw.startsWith('/')||raw.startsWith('//')||
      /[\\\x00-\x20#]/.test(raw)) throw new HttpError(400,'INVALID_REQUEST');
  const url=new URL(raw,'http://localhost');
  if (url.pathname!==raw.split('?')[0]) throw new HttpError(400,'INVALID_REQUEST');
  if (['GET','OPTIONS'].includes(req.method) &&
      (req.headers['transfer-encoding']!==undefined||Number(req.headers['content-length']??0)!==0))
    throw new HttpError(400,'UNEXPECTED_BODY');
  return url;
}
