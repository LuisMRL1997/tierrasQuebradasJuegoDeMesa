import {createMultiplayerServer} from './multiplayer-server.mjs';
import {serverConfigFromEnv} from './server-operation-config.mjs';
import {createServerTelemetry,createJsonLineWriter} from './server-telemetry.mjs';

// Fallos de arranque y proceso no imprimen errores arbitrarios de librerías,
// URLs, credenciales ni variables del entorno a stdout/stderr del proveedor.
const write=createJsonLineWriter(process.stdout);
let telemetry=createServerTelemetry({write});
let app, summaryTimer, stopping=false;

async function shutdown() {
  if (stopping) return;
  stopping=true;
  clearInterval(summaryTimer);
  if (!app) return;
  const completed=await app.close();
  if (!completed) process.exit(1);
  process.exitCode=0;
}

function fatal() {
  telemetry.lifecycle('process_fatal');
  process.exit(1);
}

async function start() {
  let config;
  try {
    config=serverConfigFromEnv();
  } catch {
    telemetry.lifecycle('configuration_invalid');
    process.exitCode=1;
    return;
  }
  telemetry=createServerTelemetry({level:config.logLevel,write});
  const args=process.argv.slice(2);
  if (args.length===1 && args[0]==='--check-config') {
    // Comprobación local: no abre puertos o RPC. Éxito por código de salida.
    telemetry.lifecycle('configuration_valid');
    return;
  }
  if (args.length) {
    telemetry.lifecycle('configuration_invalid');
    process.exitCode=1;
    return;
  }
  try {
    app=createMultiplayerServer({...config,telemetry});
    for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>shutdown().catch(fatal));
    await app.listen({port:config.port,host:config.host});
    if (stopping) return;
    telemetry.lifecycle('startup_ready',{port:config.port,mode:config.mode,persistent:!!config.roomPersistence});
    if (config.metricsIntervalMs) {
      summaryTimer=setInterval(()=>telemetry.summary(app.operationalStatus()),config.metricsIntervalMs);
      summaryTimer.unref();
    }
  } catch (error) {
    if (stopping) return;
    telemetry.lifecycle('startup_failed',{reason:error?.code});
    const completed=await app?.close();
    if (completed===false) process.exit(1);
    process.exitCode=1;
  }
}

process.on('uncaughtException',fatal);
process.on('unhandledRejection',fatal);
await start();
