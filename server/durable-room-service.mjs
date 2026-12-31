import {createRecoverableRoomService,restoreRecoverableRoomService} from './room-checkpoint.mjs';
import {HttpError} from './request-limits.mjs';

const unavailable = () => new HttpError(503,'PERSISTENCE_UNAVAILABLE');

// Una cola por registro: ninguna lectura ni SSE puede observar una operación
// entre su resolución en memoria y la confirmación de PostgreSQL.
export function createDurableRoomService({
  repository, roomOptions, maxPending=32, onUnavailable=()=>{}
}) {
  if (typeof repository?.load!=='function' || typeof repository?.commit!=='function')
    throw new TypeError('Repositorio de salas inválido');
  if (!Number.isSafeInteger(maxPending) || maxPending<1 || maxPending>128)
    throw new RangeError('Límite de operaciones pendientes inválido');

  let service, revision=0, hash, initialized=false, failed=false, dirty=false;
  let pending=0, tail=Promise.resolve(), startup;

  const ready = () => initialized && !failed;
  function fail() {
    if (!failed) {
      failed=true;
      onUnavailable();
    }
    return unavailable();
  }

  async function restore() {
    try {
      const row=await repository.load();
      if (!row || !Number.isSafeInteger(row.revision) || row.revision<0 ||
        (row.revision===0 ? row.checkpoint!==null : !row.checkpoint))
        throw new Error('Revisión de almacenamiento inválida');
      revision=row.revision;
      service=revision===0 ? createRecoverableRoomService(roomOptions) :
        restoreRecoverableRoomService(row.checkpoint,roomOptions);
      hash=service.checkpoint().stateHash;
      initialized=true;
    } catch {
      throw fail();
    }
  }

  function initialize() {
    startup ??= restore();
    return startup;
  }

  function snapshot(subject,roomId) {
    // Solo se usa desde SSE, en el callback posterior al commit.
    if (!ready() || dirty) throw unavailable();
    return service.snapshot(subject,roomId);
  }

  function run(method,args,complete,authorize=()=>{}) {
    if (!ready()) return Promise.reject(unavailable());
    if (pending>=maxPending)
      return Promise.reject(new HttpError(503,'SERVICE_BUSY'));
    if (!['dispatch','legalTargets','snapshot','invitation','heroOf'].includes(method))
      return Promise.reject(new TypeError('Operación de sala inválida'));
    pending++;
    const task=tail.then(async()=>{
      if (!ready()) throw unavailable();
      authorize(); // La credencial también puede vencer en la cola.
      let result;
      dirty=true;
      try {
        result=service[method](...args);
        // legalTargets también puede marcar una sala como fallida.
        if (method!=='snapshot' && method!=='invitation' && method!=='heroOf') {
          const checkpoint=service.checkpoint();
          if (checkpoint.stateHash!==hash) {
            if (revision===Number.MAX_SAFE_INTEGER ||
              await repository.commit(revision,checkpoint)!==true) throw unavailable();
            revision++;
            hash=checkpoint.stateHash;
          }
        }
      } catch {
        // Un timeout no demuestra que PostgreSQL haya abortado. No revertir
        // y seguir escribiendo: el siguiente arranque lee el valor durable.
        throw fail();
      } finally {
        dirty=false;
      }
      // Publicar y responder todavía dentro de la cola, después del commit.
      return complete(result);
    });
    tail=task.catch(()=>{}).finally(()=>{pending--;});
    return task;
  }

  return Object.freeze({initialize,ready,run,snapshot,drain:()=>tail,pendingCount:()=>pending});
}
