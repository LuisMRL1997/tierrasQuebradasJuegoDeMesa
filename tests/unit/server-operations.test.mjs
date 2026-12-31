import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createServerTelemetry,createJsonLineWriter} from '../../server/server-telemetry.mjs';
import {serverConfigFromEnv} from '../../server/server-operation-config.mjs';

test('configuración operativa local, puerto de proveedor y validación estricta',()=>{
  const config=serverConfigFromEnv({});
  assert.equal(config.port,8080);
  assert.equal(config.host,'127.0.0.1');
  assert.equal(config.shutdownTimeoutMs,30000);
  assert.equal(serverConfigFromEnv({PORT:'12345'}).port,12345);
  assert.equal(serverConfigFromEnv({PORT:'12345',TQ_SERVER_PORT:'12346'}).port,12346);
  for (const env of [{PORT:'abc'},{PORT:'0'},{TQ_SHUTDOWN_TIMEOUT_MS:'10'},
    {TQ_METRICS_INTERVAL_MS:'1'},{TQ_LOG_LEVEL:'debug'},
    {TQ_SERVER_HOST:'0.0.0.0'},{TQ_SERVER_MODE:'private'}]) {
    assert.throws(()=>serverConfigFromEnv(env));
  }
  assert.equal(serverConfigFromEnv({TQ_METRICS_INTERVAL_MS:'0'}).metricsIntervalMs,0);
});

test('telemetría usa categorías fijas, contabiliza abortos y limita registros individuales',()=>{
  let now=0;
  const logs=[];
  const telemetry=createServerTelemetry({level:'requests',write:entry=>logs.push(entry),
    clock:()=>now,requestLogLimit:2});
  const secret='SECRET_DO_NOT_LOG';
  const record=(url,status,abort=false)=>{
    const response=new EventEmitter();
    response.statusCode=status;
    telemetry.observe({method:secret,url,headers:{authorization:secret}},response);
    now+=4;
    response.emit(abort?'close':'finish');
    response.emit('close');
  };
  record('/api/v1/rooms/'+secret+'/events?token='+secret,200);
  record('/api/v1/commands',429);
  record('/'+secret,503);
  record('/api/v1/guests',200,true);
  telemetry.commandResult(false);
  const counters=telemetry.snapshot();
  assert.equal(counters.requests,4);
  assert.equal(counters.completed,3);
  assert.equal(counters.aborted,1);
  assert.equal(counters.rateLimited,1);
  assert.equal(counters.serverErrors,1);
  assert.equal(counters.commandsRejected,1);
  assert.equal(counters.requestLogsSuppressed,2);
  assert.equal(counters.routes.events,1);
  assert.equal(counters.routes.other,1);
  assert.equal(logs.length,2);
  assert.equal(JSON.stringify(logs).includes(secret),false);
  assert.equal(JSON.stringify(counters).includes(secret),false);
  now+=60000;
  record('/health',200);
  assert.equal(logs.length,3);
});

test('un receptor lento no acumula logs y el fallo del colector no lanza excepción',()=>{
  const stream=new EventEmitter();
  const lines=[];
  stream.write=line=>{
    lines.push(JSON.parse(line));
    return lines.length>1;
  };
  const writer=createJsonLineWriter(stream);
  writer({event:'first'});
  writer({event:'second'});
  writer({event:'third'});
  assert.equal(lines.length,1);
  stream.emit('drain');
  writer({event:'summary'});
  assert.deepEqual(lines[1],{event:'summary',sinkDrops:2});
  stream.emit('error',new Error('collector unavailable'));
  assert.doesNotThrow(()=>writer({event:'last'}));
  assert.equal(lines.length,2);
});
