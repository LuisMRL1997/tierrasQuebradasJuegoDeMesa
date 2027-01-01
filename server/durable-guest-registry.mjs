import {createGuestRegistry} from './guest-registry.mjs';
import {HttpError} from './request-limits.mjs';

const unavailable=()=>new HttpError(503,'PERSISTENCE_UNAVAILABLE');

// No publicar la credencial hasta confirmar su huella y sujeto en el registro.
export function createDurableGuestRegistry({repository,now,ttlMs,maxGuests,onUnavailable=()=>{}}) {
  if (typeof repository?.loadGuests!=='function' || typeof repository?.commitGuests!=='function' ||
      maxGuests>1024) throw new TypeError('Repositorio de invitados inválido');
  let registry, revision=0, failed=false, startup, tail=Promise.resolve(), pending=0;
  const ready=()=>!!registry&&!failed;
  function fail() {
    if (!failed) {failed=true;onUnavailable();}
    return unavailable();
  }
  async function restore() {
    try {
      const row=await repository.loadGuests();
      if (!Number.isSafeInteger(row?.revision)||row.revision<0||
          (row.revision===0?row.checkpoint!==null:!Array.isArray(row.checkpoint)))
        throw unavailable();
      revision=row.revision;
      registry=createGuestRegistry({now,ttlMs,maxGuests,records:row.checkpoint??[]});
    } catch {throw fail();}
  }
  function issue(scope) {
    if (!ready()) return Promise.reject(unavailable());
    if (pending>=32) return Promise.reject(new HttpError(503,'SERVICE_BUSY'));
    pending++;
    const task=tail.then(async()=>{
      if (!ready()) throw unavailable();
      try {
        const candidate=createGuestRegistry({now,ttlMs,maxGuests,records:registry.checkpoint()});
        const guest=candidate.issue(scope);
        if (!guest) return null;
        if (revision>=Number.MAX_SAFE_INTEGER ||
            await repository.commitGuests(revision,candidate.checkpoint())!==true) throw unavailable();
        revision++;
        registry=candidate;
        return guest;
      } catch {throw fail();}
    });
    tail=task.catch(()=>{}).finally(()=>{pending--;});
    return task;
  }
  return Object.freeze({initialize:()=>startup??=restore(),ready,issue,
    authenticate:header=>ready()?registry.authenticate(header):null,drain:()=>tail,pendingCount:()=>pending});
}
