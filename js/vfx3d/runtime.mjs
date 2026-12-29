// Ciclo de vida de los efectos. Las figuras se crean con una fábrica inyectada.
export const QUALITY = Object.freeze({
  off: { density: 0, limit: 0 },
  low: { density: 0.4, limit: 120 },
  medium: { density: 0.7, limit: 260 },
  high: { density: 1, limit: 480 }
});

// El fotograma fijo dura lo mismo que un paso de la reproducción.
const STILL_SECONDS = 1.1;

export function createVfxRuntime({ factory, quality = 'high', reduced = false }) {
  const active = new Set();
  const persistent = new Map();
  let level = quality;
  let calm = reduced;
  let particles = 0;

  function create(instance) {
    const { density, limit } = QUALITY[level];
    if (!density) return null;
    const scale = calm ? density * 0.5 : density;
    const count = Math.max(1, Math.round((instance.params.count ?? 1) * scale));
    if (particles + count > limit) return null;
    const figure = factory.create({ ...instance, params: { ...instance.params, count }, reduced: calm });
    particles += count;
    return { instance, figure, count, age: 0 };
  }

  function release(entry) {
    entry.figure.dispose();
    particles -= entry.count;
  }

  function cancel() {
    for (const entry of active) release(entry);
    active.clear();
  }

  function clear() {
    cancel();
    for (const entry of persistent.values()) release(entry);
    persistent.clear();
  }

  return {
    // still: fotograma fijo del impacto para movimiento reducido o revisión en pausa.
    play(instances, { still = false } = {}) {
      for (const instance of instances) {
        const entry = create(instance);
        if (!entry) continue;
        entry.still = still;
        active.add(entry);
      }
    },
    // La lista representa el estado real: lo ausente desaparece sin temporizadores propios.
    setPersistent(entries) {
      const wanted = new Map(entries.map(entry => [entry.key, entry]));
      for (const [key, entry] of persistent) {
        if (wanted.get(key)?.signature === entry.signature) continue;
        release(entry);
        persistent.delete(key);
      }
      for (const [key, { signature, instance }] of wanted) {
        if (persistent.has(key)) continue;
        const entry = create(instance);
        if (entry) persistent.set(key, { ...entry, signature });
      }
    },
    // elapsed: tiempo real, que sigue corriendo cuando la animación está detenida.
    update(dt, elapsed = dt) {
      for (const entry of active) {
        const { start, duration } = entry.instance;
        if (entry.still) {
          entry.age += elapsed;
          if (entry.age >= STILL_SECONDS) {
            release(entry);
            active.delete(entry);
          } else {
            entry.figure.update(0.5, 0);
          }
          continue;
        }
        entry.age += dt;
        const progress = (entry.age - start) / duration;
        if (progress >= 1) {
          release(entry);
          active.delete(entry);
        } else {
          entry.figure.update(progress, entry.age);
        }
      }
      for (const entry of persistent.values()) {
        if (!calm) entry.age += dt;
        entry.figure.update((entry.age / 2) % 1, entry.age);
      }
    },
    cancel,
    clear,
    configure({ quality: next = level, reduced: nextReduced = calm } = {}) {
      if (next === level && nextReduced === calm) return false;
      if (!Object.hasOwn(QUALITY, next)) throw new Error(`Calidad desconocida: ${next}.`);
      clear();
      level = next;
      calm = nextReduced;
      return true;
    },
    stats: () => ({ active: active.size, persistent: persistent.size, particles, quality: level, reduced: calm }),
    dispose() {
      clear();
      factory.dispose();
    }
  };
}
