// Dibujo adaptable: un equipo que no llega dibuja menos píxeles, y menos veces, para seguir atendiendo clics.
const SLOW_FRAME_MS = 100;
const SLOW_FRAMES = 3;
const STEP = 0.7;
const FLOOR = 0.5;
// Ya en el mínimo, tras un fotograma lento se descansa en proporción a lo que costó.
const REST = 2;
// Acota la pausa: al volver de una pestaña en segundo plano el hueco puede durar minutos.
const MAX_REST_MS = 3000;

export function createResolutionGovernor(maximum) {
  let ratio = maximum;
  let last = null;
  let slow = 0;
  let draws = false;
  let restUntil = 0;
  let drops = 0;

  // Devuelve true cuando hay que aplicar una resolución nueva. No vuelve a subir para no oscilar.
  function adapt(now, cost) {
    // Solo el hueco que sigue a un fotograma dibujado mide lo que cuesta dibujar.
    if (!draws) return false;
    slow = cost > SLOW_FRAME_MS ? slow + 1 : 0;
    if (ratio <= FLOOR) {
      if (slow) restUntil = now + Math.min(cost * REST, MAX_REST_MS);
      return false;
    }
    if (slow < SLOW_FRAMES) return false;
    slow = 0;
    ratio = Math.max(FLOOR, ratio * STEP);
    drops++;
    return true;
  }

  return {
    get ratio() { return ratio; },
    get economy() { return drops >= 2; },
    get draws() { return draws; },
    sample(now, cost = now - last) {
      if (cost === null) slow = 0;
      const changed = cost !== null && adapt(now, cost);
      last = now;
      draws = now >= restUntil;
      return changed;
    },
    // La cámara solo avanza al dibujar: los clics se proyectan sobre la imagen que está en pantalla.
    paint(aim, draw) {
      if (!draws) return;
      aim();
      draw();
    },
    // El lienzo se ha borrado: el siguiente fotograma se dibuja sin esperar.
    wake() {
      restUntil = 0;
    }
  };
}
