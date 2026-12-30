import {randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';

const events=new Set(['startup_ready','startup_failed','configuration_valid','configuration_invalid',
  'persistence_unavailable','writer_lease_acquired','writer_lease_unavailable','writer_lease_release_failed','shutdown_started','shutdown_complete','shutdown_timeout','process_fatal']);
const routeNames=['health','live','ready','guests','commands','room','targets','events','other'];
const safeMethods=new Set(['GET','POST','OPTIONS']);

// Si el colector deja de leer stdout, no acumular indefinidamente registros
// del proceso: el primer write que aplica contrapresión es el último en cola.
export function createJsonLineWriter(stream) {
  let blocked=false, failed=false, dropped=0;
  stream.on('drain',()=>{blocked=false;});
  stream.on('error',()=>{failed=true;});
  return entry=>{
    if (blocked||failed) {
      dropped++;
      return;
    }
    const summary=dropped?{...entry,sinkDrops:dropped}:entry;
    dropped=0;
    try {
      blocked=!stream.write(JSON.stringify(summary)+'\n');
    } catch {
      failed=true;
    }
  };
}

function routeLabel(raw) {
  if (typeof raw!=='string'||raw.length>2048) return 'other';
  const path=raw.split('?')[0];
  switch(path) {
    case '/health': return 'health';
    case '/health/live': return 'live';
    case '/health/ready': return 'ready';
    case '/api/v1/guests': return 'guests';
    case '/api/v1/commands': return 'commands';
  }
  const route=/^\/api\/v1\/rooms\/[A-Za-z0-9_-]{1,128}(?:\/(targets|events))?$/.exec(path);
  return route ? route[1]??'room' : 'other';
}

// Solo etiquetas fijas y números del proceso. Nunca serializar req, res,
// errores originales, configuraciones, checkpoints o cuerpos de la API.
export function createServerTelemetry({level='summary',write=()=>{},clock=()=>performance.now(),
  requestLogLimit=120}={}) {
  if (!['summary','requests','off'].includes(level)) throw new TypeError('Nivel de log inválido');
  const counters={requests:0,completed:0,aborted:0,active:0,success:0,clientErrors:0,
    serverErrors:0,rateLimited:0,commandsRejected:0,commandsRoomFailed:0,
    requestLogsSuppressed:0,requestDurationMsTotal:0,requestDurationMsMax:0};
  const routes=Object.fromEntries(routeNames.map(name=>[name,0]));
  let windowStart=clock(), emitted=0;
  function emit(event,fields={}) {
    if (level==='off') return;
    try {
      write({timestamp:new Date().toISOString(),event,...fields});
    } catch {
      // Un colector de logs no es parte de la transacción ni puede cambiar su ACK.
    }
  }

  function observe(req,res) {
    const route=routeLabel(req.url);
    const method=safeMethods.has(req.method)?req.method:'OTHER';
    const requestId=randomUUID();
    const started=clock();
    counters.requests++;
    counters.active++;
    routes[route]++;
    let recorded=false;
    function record(aborted) {
      if (recorded) return;
      recorded=true;
      counters.active--;
      const durationMs=Math.max(0,Math.round(clock()-started));
      counters.requestDurationMsTotal+=durationMs;
      counters.requestDurationMsMax=Math.max(counters.requestDurationMsMax,durationMs);
      const status=aborted?null:res.statusCode;
      if (aborted) counters.aborted++;
      else {
        counters.completed++;
        if (status>=200 && status<400) counters.success++;
        if (status>=400 && status<500) counters.clientErrors++;
        if (status>=500) counters.serverErrors++;
        if (status===429) counters.rateLimited++;
      }
      if (level!=='requests' && !(level==='summary'&&(aborted||status>=500))) return;
      const time=clock();
      if (time-windowStart>=60000 || time<windowStart) {
        windowStart=time;
        emitted=0;
      }
      if (emitted>=requestLogLimit) {
        counters.requestLogsSuppressed++;
        return;
      }
      emitted++;
      emit('http_request',{requestId,route,method,status,aborted,durationMs});
    }
    res.once('finish',()=>record(false));
    res.once('close',()=>record(!res.writableFinished));
    return requestId;
  }

  function commandResult(accepted,roomFailed=false) {
    if (accepted===false) counters.commandsRejected++;
    if (roomFailed) counters.commandsRoomFailed++;
  }

  function lifecycle(event,{port,mode,persistent,reason}={}) {
    if (!events.has(event)) return;
    if (event==='startup_ready' && Number.isInteger(port) && port>0 && port<=65535 &&
        ['local','lan','private','render','railway'].includes(mode)) {
      emit(event,{port,mode,persistent:persistent===true});
    } else if (event==='startup_failed' &&
        ['EADDRINUSE','EACCES','EADDRNOTAVAIL','PERSISTENCE_UNAVAILABLE'].includes(reason)) {
      emit(event,{reason});
    } else {
      emit(event);
    }
  }

  function snapshot() {
    return {...counters,routes:{...routes}};
  }

  function summary({ready,draining,activeStreams,pendingRooms,pendingGuests}) {
    const memory=process.memoryUsage();
    emit('server_summary',{ready:ready===true,draining:draining===true,activeStreams,
      pendingRooms,pendingGuests,uptimeSeconds:Math.floor(process.uptime()),
      rssBytes:memory.rss,heapUsedBytes:memory.heapUsed,...snapshot()});
  }

  return Object.freeze({observe,commandResult,lifecycle,snapshot,summary});
}
