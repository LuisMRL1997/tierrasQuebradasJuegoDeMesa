import {performance} from 'node:perf_hooks';
import {HttpError} from './request-limits.mjs';

// La base concede 60 s; el proceso usa como máximo 50 s desde el envío,
// no desde la respuesta. Un fallo observado nunca se subsana en el mismo
// proceso: se restaura desde los checkpoints después de un nuevo arranque.
export function createWriterLease({repository,clock=()=>performance.now(),wallClock=Date.now,
  onUnavailable=()=>{},onAcquired=()=>{},onReleaseFailure=()=>{}}) {
  if (['acquireLease','renewLease','releaseLease'].some(name=>typeof repository?.[name]!=='function'))
    throw new TypeError('Repositorio sin protección de escritor');
  let state='idle',deadline=0,wallDeadline=0,lastAttempt=0,lastWall=0,timer,renewal,acquired=false,closing;
  const unavailable=()=>new HttpError(503,'PERSISTENCE_UNAVAILABLE');

  function fail() {
    if (state==='starting'||state==='active') {
      state='failed';
      clearInterval(timer);
      onUnavailable();
    }
    return unavailable();
  }

  function ready() {
    if (state==='active'&&(clock()>=deadline||wallClock()>=wallDeadline)) fail();
    return state==='active';
  }

  async function initialize() {
    if (state!=='idle') throw unavailable();
    state='starting';
    lastAttempt=clock();
    lastWall=wallClock();
    try {
      if (await repository.acquireLease()!==true) throw fail();
      acquired=true;
      deadline=lastAttempt+50000;
      wallDeadline=lastWall+50000;
      state='active';
      if (!ready()) throw unavailable();
      timer=setInterval(()=>{
        if (ready()&&clock()-lastAttempt>=15000) void refresh();
      },1000);
      timer.unref();
      onAcquired();
    } catch {
      throw fail();
    }
  }

  function refresh() {
    if (renewal) return renewal;
    if (!ready()) return Promise.resolve(false);
    lastAttempt=clock();
    lastWall=wallClock();
    renewal=(async()=>{
      try {
        const renewed=await repository.renewLease();
        if (!ready()) return false;
        if (renewed!==true) throw fail();
        deadline=lastAttempt+50000;
        wallDeadline=lastWall+50000;
        return ready();
      } catch {
        fail();
        return false;
      }
    })();
    const task=renewal;
    task.then(()=>{if(renewal===task) renewal=undefined;});
    return task;
  }

  function close() {
    if (closing) return closing;
    clearInterval(timer);
    state='closing';
    closing=(async()=>{
      await renewal;
      if (acquired) {
        try {
          // Un propietario anterior nunca libera al escritor que lo reemplazó.
          if (await repository.releaseLease()!==true) onReleaseFailure();
        } catch {
          onReleaseFailure();
        }
      }
      state='closed';
    })();
    return closing;
  }

  return Object.freeze({initialize,ready,refresh,close});
}
