// Resolución adaptable: un equipo que no llega dibuja menos píxeles para seguir atendiendo clics.
const SLOW_FRAME_MS = 100;
const SLOW_FRAMES = 3;
const STEP = 0.7;
const FLOOR = 0.5;

export function createResolutionGovernor(maximum) {
  let ratio = maximum;
  let last = null;
  let slow = 0;
  return {
    get ratio() { return ratio; },
    // Devuelve true cuando hay que aplicar una resolución nueva. No vuelve a subir para no oscilar.
    sample(now) {
      slow = last !== null && now - last > SLOW_FRAME_MS ? slow + 1 : 0;
      last = now;
      if (slow < SLOW_FRAMES || ratio <= FLOOR) return false;
      slow = 0;
      ratio = Math.max(FLOOR, ratio * STEP);
      return true;
    }
  };
}
