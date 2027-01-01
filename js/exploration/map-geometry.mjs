// Plano de un escenario a partir de sus propios datos: suelos, obstáculos y accesos. Puro.
import { colliders } from '../scenarios3d/collision.mjs';

// Por debajo de este lado (farolas, barriles) no aporta nada para orientarse.
const SMALLEST = 0.8;

export function mapGeometry(map) {
  const people = new Set(map.npcs.map(npc => npc.id));
  return {
    id: map.id,
    name: map.name,
    width: map.size.width,
    depth: map.size.depth,
    ground: map.ground,
    areas: map.terrain.map(({ type, x, z, width, depth }) => ({ type, x, z, width, depth })),
    blocks: colliders(map)
      .filter(box => !people.has(box.id) && Math.max(box.halfW, box.halfD) * 2 >= SMALLEST)
      .map(({ x, z, halfW, halfD, angle }) => ({ x, z, width: halfW * 2, depth: halfD * 2, angle: angle * 180 / Math.PI }))
  };
}

// Ventana cuadrada alrededor de un punto sin salirse del plano; un plano pequeño se ve entero.
export function viewWindow({ width, depth }, center, span) {
  const side = Math.min(span, Math.max(width, depth));
  const axis = (value, length) => (length <= side ? -side / 2 : Math.max(-length / 2, Math.min(length / 2 - side, value - side / 2)));
  return { x: axis(center.x, width), z: axis(center.z, depth), size: side };
}
