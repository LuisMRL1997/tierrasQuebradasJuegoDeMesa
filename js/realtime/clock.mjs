export const STEP = 1 / 60;
const MAX_FRAME = 0.15;

export function fixedClock(step) {
  let pending = 0;
  return {
    advance(elapsed) {
      if (!Number.isFinite(elapsed) || elapsed <= 0) return;
      pending += Math.min(elapsed, MAX_FRAME);
      while (pending >= STEP - 1e-9) {
        pending -= STEP;
        step(STEP);
      }
    },
    reset() {
      pending = 0;
    }
  };
}
