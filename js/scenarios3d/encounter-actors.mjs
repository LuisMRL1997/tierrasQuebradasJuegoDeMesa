import { encounterFigures, nearbyEncounter, showsEncounter } from '../exploration/encounter-presentation.mjs';
import { freeSpot } from '../exploration/path.mjs';
import { createActor } from './actors.mjs';
import { terrainAt } from './collision.mjs';

const offsets = [[0.35, 0.5], [-0.57, 0.64], [0.16, -0.64]];

export function createEncounterActors(scene, loader, report) {
  let figures = [];
  let range = '';

  function load(map, entry, walker) {
    const { item, models, sink } = entry;
    const taken = [];
    entry.loading = true;
    void Promise.allSettled(models.map((model, index) => {
      const [dx, dz] = offsets[index];
      const spot = freeSpot(map, walker, { x: item.x + dx, z: item.z + dz }, taken);
      taken.push(spot);
      return createActor(null, loader, { model: model.config, staticPose: true }).then(actor => {
        const height = terrainAt(map, spot.x, spot.z).elevation - sink;
        actor.root.position.set(spot.x, height, spot.z);
        actor.root.rotation.y = Math.atan2(dx, -dz);
        return actor;
      });
    })).then(loaded => {
      const ready = loaded.filter(result => result.status === 'fulfilled').map(result => result.value);
      if (!figures.includes(entry)) {
        for (const actor of ready) actor.dispose();
        return;
      }
      entry.actors = ready;
      for (const actor of ready) {
        actor.root.visible = entry.shown;
        scene.add(actor.root);
      }
      const failure = loaded.find(result => result.status === 'rejected');
      if (failure) report(failure.reason);
    });
  }

  return {
    setup(map, members) {
      figures = encounterFigures(map, members);
    },
    sync(map, state, point, radius, walker, changed = false) {
      const x = Math.floor(point.x / 2);
      const z = Math.floor(point.z / 2);
      const key = `${x}:${z}:${radius}`;
      if (!changed && range === key) return;
      range = key;
      const center = { x: x * 2 + 1, z: z * 2 + 1 };
      for (const entry of figures) {
        const { item, actors } = entry;
        entry.shown = nearbyEncounter(item, center, radius) && showsEncounter(map, state, item);
        if (entry.shown && !entry.loading) load(map, entry, walker);
        for (const actor of actors ?? []) actor.root.visible = entry.shown;
      }
    },
    hasFigure(item) {
      return figures.some(entry => entry.item === item && entry.actors?.length);
    },
    clear() {
      for (const { actors } of figures) for (const actor of actors ?? []) actor.dispose();
      figures = [];
      range = '';
    }
  };
}
