// Figuras de los demás jugadores: caminan hacia la última posición recibida.
const SPEED = 3.4;
const ARRIVED = 0.08;
// Más lejos que esto se recoloca: es un cambio de escenario o una desconexión.
const TELEPORT = 4;

export function createPeers(party) {
  const goals = new Map();
  return {
    aim(id, { x, z, rotation = 0 }) {
      goals.set(id, { x, z, rotation });
    },
    step(walker, map, ids, dt) {
      for (const id of ids) {
        const goal = goals.get(id);
        if (!goal || !party.get(id)) continue;
        const { x, z } = party.pose(id);
        const distance = Math.hypot(goal.x - x, goal.z - z);
        if (distance > TELEPORT) party.place(map, id, goal);
        else if (distance > ARRIVED) {
          const stride = Math.min(distance, SPEED * dt * (distance > 1 ? 1 : 0.6));
          const moved = party.walk(walker, id, (goal.x - x) / distance * stride, (goal.z - z) / distance * stride, distance > 1);
          // Si una esquina lo frena, se salta a donde el otro jugador ya está.
          if (moved < stride * 0.2) party.place(map, id, goal);
          continue;
        } else party.place(map, id, goal);
        party.idle(id);
        goals.delete(id);
      }
    }
  };
}
