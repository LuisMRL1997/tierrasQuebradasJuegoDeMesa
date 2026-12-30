// El ciclo de vida HTTP espera handlers, no solo sockets: un cliente puede
// perder la conexión mientras el commit sigue en curso.
export function createServerLifecycle({server,initialize,validateHost,closeStreams,
  drainPersistence,timeoutMs,telemetry}) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs<1 || timeoutMs>120000)
    throw new RangeError('Plazo de apagado inválido');
  let state='idle', startup, closing;
  const pending=new Set();

  function listen({port=8080,host='127.0.0.1'}={}) {
    if (state!=='idle') return Promise.reject(new Error('El servidor no puede volver a escuchar'));
    state='starting';
    startup=(async()=>{
      validateHost(host);
      await initialize();
      if (state!=='starting') throw new Error('Arranque cancelado por apagado');
      return new Promise((resolve,reject)=>{
        server.once('error',reject);
        server.listen({port,host},()=>{
          server.off('error',reject);
          if (state==='starting') state='running';
          resolve(server.address());
        });
      });
    })();
    return startup;
  }

  function track(work) {
    const task=Promise.resolve().then(work);
    pending.add(task);
    const forget=()=>pending.delete(task);
    task.then(forget,forget);
    return task;
  }

  async function graceful() {
    await startup?.catch(()=>{});
    const stopped=server.listening?new Promise((resolve,reject)=>{
      server.close(error=>error?reject(error):resolve());
      server.closeIdleConnections();
    }):Promise.resolve();
    // Adjuntar el listener ahora, incluso si hay un commit lento por delante.
    const queued=(async()=>{
      while(pending.size) await Promise.allSettled([...pending]);
      await drainPersistence();
    })();
    await Promise.all([stopped,queued]);
    return true;
  }

  function close() {
    if (closing) return closing;
    state='draining';
    telemetry.lifecycle('shutdown_started');
    closeStreams();
    let timer;
    const deadline=new Promise(resolve=>{
      timer=setTimeout(()=>resolve(false),timeoutMs);
    });
    closing=Promise.race([graceful().catch(()=>false),deadline]).then(completed=>{
      clearTimeout(timer);
      if (!completed) {
        // El resultado durable de operaciones pendientes puede ser incierto.
        // El lanzador termina el proceso con código no cero y exige restaurar.
        server.closeAllConnections();
        telemetry.lifecycle('shutdown_timeout');
      } else {
        state='closed';
        telemetry.lifecycle('shutdown_complete');
      }
      return completed;
    });
    return closing;
  }

  return Object.freeze({listen,track,close,ready:()=>state==='running',
    draining:()=>state==='draining'||state==='closed'});
}
