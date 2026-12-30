import {roomPersistenceFromEnv} from './room-persistence-config.mjs';
import {createServerSecurity,securityFromEnv} from './server-security.mjs';
import {renderDeploymentFromEnv} from './render-config.mjs';
import {railwayDeploymentFromEnv} from './railway-config.mjs';

function integer(raw,name,fallback,min,max) {
  if (raw===undefined) return fallback;
  if (typeof raw!=='string' || !/^\d+$/.test(raw))
    throw new TypeError(name+' debe ser un entero');
  const value=Number(raw);
  if (!Number.isSafeInteger(value) || value<min || value>max)
    throw new RangeError(name+' fuera de intervalo');
  return value;
}

// No lee archivos, no conecta a Supabase ni imprime variables del entorno.
export function serverConfigFromEnv(env=process.env) {
  const security=securityFromEnv(env);
  const render=security.mode==='render'?renderDeploymentFromEnv(env):undefined;
  const railway=security.mode==='railway'?railwayDeploymentFromEnv(env):undefined;
  if (render) security.renderEdge=render.renderEdge;
  else if (!railway&&(env.TQ_RENDER_FREE_EDGE==='1'||env.RENDER==='true'))
    throw new TypeError('Render requiere el perfil dedicado');
  if (railway) {
    security.railwayEdge=railway.railwayEdge;
    security.railwayDomain=railway.railwayDomain;
  } else if (env.TQ_RAILWAY_ISOLATED_EDGE==='1'||env.RAILWAY_PROJECT_ID) {
    throw new TypeError('Railway requiere el perfil dedicado');
  }
  const host=env.TQ_SERVER_HOST || '127.0.0.1';
  const port=integer(env.TQ_SERVER_PORT??env.PORT,'TQ_SERVER_PORT/PORT',8080,1,65535);
  const guestTtlMs=integer(env.TQ_GUEST_TTL_MS,'TQ_GUEST_TTL_MS',43200000,60000,30*86400000);
  const shutdownTimeoutMs=integer(env.TQ_SHUTDOWN_TIMEOUT_MS,'TQ_SHUTDOWN_TIMEOUT_MS',30000,1000,120000);
  const metricsIntervalMs=integer(env.TQ_METRICS_INTERVAL_MS,'TQ_METRICS_INTERVAL_MS',60000,0,3600000);
  if (metricsIntervalMs!==0 && metricsIntervalMs<10000)
    throw new RangeError('TQ_METRICS_INTERVAL_MS debe ser 0 o al menos 10000');
  const logLevel=env.TQ_LOG_LEVEL??'summary';
  if (!['summary','requests','off'].includes(logLevel))
    throw new TypeError('TQ_LOG_LEVEL debe ser summary, requests u off');
  createServerSecurity(security).validateHost(host);
  const cloud=render??railway;
  const roomPersistence=roomPersistenceFromEnv(env,{leased:!!cloud,rulesVersion:cloud?.rulesVersion});
  if ((security.mode==='private'||cloud)&&!roomPersistence)
    throw new Error('El despliegue privado requiere persistencia Supabase');
  return {...security,host,port,guestTtlMs,roomPersistence,shutdownTimeoutMs,metricsIntervalMs,logLevel};
}
