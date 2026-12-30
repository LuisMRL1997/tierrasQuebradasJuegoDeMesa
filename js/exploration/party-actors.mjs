// Figuras del grupo: el personaje controlado obedece al jugador y los demás le siguen.
import { terrainAt } from '../scenarios3d/collision.mjs';
import { createActor } from '../scenarios3d/actors.mjs';
import { clearLine, findPath, SPACING } from './path.mjs';

const FOLLOW_DISTANCE = 0.75;
const SPEED_APART = 2;

export function createPartyActors(loader) {
  const actors = new Map();
  let highlighted = null;

  const routes = new Map();

  // En línea recta si se puede; si no, por una ruta que se conserva mientras siga sirviendo.
  function waypoint(map, walker, id, from, goal) {
    if (clearLine(walker, from, goal)) {
      routes.delete(id);
      return goal;
    }
    let route = routes.get(id);
    if (!route || Math.hypot(route.goal.x - goal.x, route.goal.z - goal.z) > 0.8 || !route.points.length) {
      route = { goal: { x: goal.x, z: goal.z }, points: findPath(map, walker, from, goal) };
      routes.set(id, route);
    }
    while (route.points.length > 1 && Math.hypot(route.points[0].x - from.x, route.points[0].z - from.z) < 0.15) {
      route.points.shift();
    }
    return route.points[0] ?? from;
  }

  const settle = (actor, map, x, z) => actor.root.position.set(x, terrainAt(map, x, z).elevation, z);

  return {
    // members: [{ id, config }] con un identificador de preset o una ficha completa.
    async load(members) {
      for (const { id, config } of members) {
        if (!actors.has(id)) actors.set(id, await createActor(config, loader, { hero: true }));
      }
    },
    get: id => actors.get(id),
    add(scene) {
      for (const actor of actors.values()) scene.add(actor.root);
    },
    place(map, id, { x, z, rotation = 0 }) {
      const actor = actors.get(id);
      settle(actor, map, x, z);
      actor.root.rotation.y = rotation * Math.PI / 180;
    },
    pose(id) {
      const { position, rotation } = actors.get(id).root;
      return { x: position.x, z: position.z, rotation: rotation.y * 180 / Math.PI };
    },
    highlight(id) {
      if (highlighted === id) return;
      highlighted = id;
      for (const [key, actor] of actors) actor.mark(key === id);
    },
    walk(walker, id, dx, dz, run) {
      const actor = actors.get(id);
      const from = actor.root.position;
      const next = walker.move(from, dx, dz);
      const moved = Math.hypot(next.x - from.x, next.z - from.z);
      from.set(next.x, next.y, next.z);
      actor.root.rotation.y = Math.atan2(dx, dz);
      actor.play(run ? 'run' : 'walk');
      return moved;
    },
    idle(id) {
      routes.delete(id);
      actors.get(id).play('idle');
    },
    // Cada acompañante sigue al anterior rodeando los obstáculos y sin pisar a nadie.
    follow(map, walker, ids, leaderId, speed, dt, others = []) {
      let ahead = actors.get(leaderId);
      const placed = [ahead.root.position, ...others];
      for (const id of ids) {
        if (id === leaderId) continue;
        const actor = actors.get(id);
        const from = actor.root.position;
        const goal = ahead.root.position;
        const distance = Math.hypot(goal.x - from.x, goal.z - from.z);
        let moving = false;
        if (distance > FOLLOW_DISTANCE) {
          const next = waypoint(map, walker, id, from, goal);
          const length = Math.hypot(next.x - from.x, next.z - from.z);
          const stride = Math.min(speed * dt, length, distance - FOLLOW_DISTANCE);
          if (length > 0.01 && stride > 0.001) {
            this.walk(walker, id, (next.x - from.x) / length * stride, (next.z - from.z) / length * stride, distance > 2.5);
            moving = true;
          }
        } else routes.delete(id);
        for (const other of placed) {
          const dx = from.x - other.x;
          const dz = from.z - other.z;
          const gap = Math.hypot(dx, dz);
          if (gap >= SPACING) continue;
          const push = Math.min(SPACING - gap, SPEED_APART * dt);
          const next = walker.move(from, (gap ? dx / gap : 1) * push, (gap ? dz / gap : 0) * push);
          from.set(next.x, next.y, next.z);
        }
        if (!moving) actor.play('idle');
        placed.push(from);
        ahead = actor;
      }
    },
    down(id) {
      actors.get(id).play('death');
    },
    // Recorre en línea recta hasta el destino; es presentación del despliegue, no movimiento de juego.
    glide(map, id, from, to, progress) {
      const actor = actors.get(id);
      settle(actor, map, from.x + (to.x - from.x) * progress, from.z + (to.z - from.z) * progress);
      if (progress < 1) actor.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      actor.play(progress < 1 ? 'walk' : 'idle');
    },
    update(dt) {
      for (const actor of actors.values()) actor.update(dt);
    },
    remove() {
      for (const actor of actors.values()) actor.root.removeFromParent();
    },
    dispose() {
      for (const actor of actors.values()) actor.dispose();
      actors.clear();
      highlighted = null;
    }
  };
}
