// Pasos de quienes no maneja este jugador: cuentan la distancia recorrida por cada figura.
export const STRIDE = 0.8;
export const HEARING = 14;
// Un salto mayor es una recolocación (otro escenario, reconexión), no una zancada.
const JUMP = 2;

export function createFootsteps(stride = STRIDE) {
  const walked = new Map();
  return {
    // Devuelve true cuando la figura completa un paso.
    track(id, { x, z }) {
      const last = walked.get(id);
      const distance = last ? Math.hypot(x - last.x, z - last.z) : 0;
      const total = distance > JUMP ? 0 : (last?.total ?? 0) + distance;
      walked.set(id, { x, z, total: total >= stride ? 0 : total });
      return total >= stride;
    },
    clear() {
      walked.clear();
    }
  };
}

// Posición de la fuente respecto a quien escucha, en ejes de pantalla (x a la derecha).
export function heardFrom(listener, source, angle) {
  const dx = source.x - listener.x;
  const dz = source.z - listener.z;
  return { x: dx * Math.cos(angle) - dz * Math.sin(angle), z: dx * Math.sin(angle) + dz * Math.cos(angle) };
}
