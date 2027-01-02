// La lógica de exploración sigue su propio reloj. Solo se limita el dibujo del escenario.
const IDLE_INTERVAL = 250;

export function createExplorationRenderClock() {
  let mode = null;
  let previous = null;
  let revision = null;
  let frameCost = null;
  let firstGap = null;

  return {
    get mode() { return mode; },
    get frameCost() { return frameCost; },
    reset() {
      mode = previous = revision = null;
      frameCost = firstGap = null;
    },
    // null significa que no hace falta dibujar este fotograma.
    next(time, { covered = false, modal = false, reducedIdle = false, visualRevision = 0 } = {}) {
      const next = covered ? 'covered' : modal ? 'modal' : reducedIdle ? 'idle' : 'active';
      const changed = next !== mode || visualRevision !== revision;
      if (covered) {
        mode = next;
        previous = null;
        frameCost = firstGap = null;
        return null;
      }
      // Mide el primer RAF tras pedir el dibujo, no toda la espera hasta el siguiente dibujo.
      if (previous !== null) firstGap ??= Math.max(0, time - previous);
      if (!changed && (next === 'modal' || (next === 'idle' && time - previous < IDLE_INTERVAL))) return null;

      // No recuperar el tiempo transcurrido bajo una pantalla opaca o un modal.
      const elapsed = previous === null || next === 'modal' || mode === 'modal'
        ? 0 : Math.max(0, (time - previous) / 1000);
      frameCost = mode === next && next !== 'modal' ? firstGap : null;
      firstGap = null;
      mode = next;
      previous = time;
      revision = visualRevision;
      return Math.min(next === 'idle' ? IDLE_INTERVAL / 1000 : 0.05, elapsed);
    }
  };
}
