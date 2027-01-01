// Cola de las instantáneas del combate compartido: reproduce cada acción confirmada una sola vez.
// Con más pendientes que esto se salta a la situación actual sin reproducirlas.
export const MAX_BACKLOG = 4;

const PACE = { step: 700, all: 3000 };
// Sin animaciones basta con que los sonidos no se amontonen.
const STILL_PACE = { step: 120, all: 600 };
const AUDIBLE = /esquiv|bloque|armadura|crític|fall[oa]/i;

// Los cambios y avisos audibles se suceden sin controles propios; devuelve cómo interrumpirlos.
export function playSteps({ events, cast }, { scene, still, timers = globalThis }, finished) {
  const steps = events.filter(event => event.from !== undefined || AUDIBLE.test(event.detail ?? ''));
  const pace = still ? STILL_PACE : PACE;
  const gap = Math.min(pace.step, pace.all / (steps.length || 1));
  let index = 0;
  let timer;
  const next = () => {
    if (index >= steps.length) return finished();
    scene.play(steps[index++], { paused: still, advanceScene: true, soundOnly: still });
    timer = timers.setTimeout(next, gap);
  };
  if (cast) scene.cast(cast, { soundOnly: still });
  next();
  return () => timers.clearTimeout(timer);
}

export function createCombatReplay({ present, show, ready = () => true }) {
  let queue = [];
  let heard = null;
  let received = -1;
  let playing = false;
  let epoch = 0;
  let cancel = null;
  let current = null;

  function stop() {
    cancel?.();
    cancel = null;
    playing = false;
    epoch++;
  }

  function drain() {
    while (!playing && queue.length) {
      const { snapshot, steps } = queue.shift();
      if (!steps || !ready()) {
        show(snapshot, false);
        continue;
      }
      playing = true;
      current = snapshot;
      const turn = epoch;
      const halt = present(steps, () => {
        if (turn !== epoch) return;
        playing = false;
        cancel = null;
        show(snapshot, true);
        drain();
      });
      if (playing && turn === epoch) cancel = halt;
    }
  }

  return {
    accept(snapshot) {
      const { presentation, gameRevision, seq } = snapshot;
      // La primera instantánea, tras cargar o reconectar, solo fija la base.
      const first = heard === null;
      if (!first && seq < received) return;
      const repeated = seq === received;
      received = seq;
      const fresh = !first && presentation?.revision === gameRevision && presentation.revision > heard;
      heard = first ? gameRevision : Math.max(heard, gameRevision);
      if (repeated && playing) return;
      if (queue.length >= MAX_BACKLOG) queue = [{ snapshot, steps: null }];
      else queue.push({ snapshot, steps: fresh ? presentation : null });
      drain();
    },
    // Lo que quede a medias no se continúa: al volver se parte de la situación actual.
    reset() {
      queue = [];
      heard = null;
      received = -1;
      stop();
    },
    // El jugador quiere actuar: se muestra ya la situación más reciente.
    skip() {
      if (!playing) return;
      stop();
      const latest = queue.at(-1)?.snapshot ?? current;
      queue = [];
      show(latest, true);
    },
    get playing() {
      return playing;
    }
  };
}
