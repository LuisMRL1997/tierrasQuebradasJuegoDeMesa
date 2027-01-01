// Diferencias de mando entre explorar en solitario y en cooperativo. Sin DOM ni Three.js.

// En solitario el mando pasa a quien siga en pie; en cooperativo cada jugador conserva su héroe, caído o no.
export function steering(controlled, standing, shared) {
  if (shared) return { controlled, able: standing.includes(controlled) };
  return { controlled: !standing.length || standing.includes(controlled) ? controlled : standing[0], able: true };
}

// Qué hacer con un acecho junto al que se llega; en cooperativo no hay combate montado en el
// explorador y lo inicia el servidor al recibir la posición.
export function ambushSpring({ remote, encounter, start, pose }) {
  if (remote) return () => remote.near(pose());
  return encounter ? item => start(item.encounter ?? item.id) : null;
}
