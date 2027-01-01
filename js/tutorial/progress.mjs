export const TUTORIAL_KEY = 'tq:tutorial';

export function tutorialProgress(storage) {
  let fallback = { mode: 'off', seen: [] };
  let persistent = true;
  function read() {
    if (persistent) {
      try {
        const saved = JSON.parse(storage().getItem(TUTORIAL_KEY));
        if (['active', 'skipped'].includes(saved?.mode) && Array.isArray(saved.seen)) {
          fallback = { mode: saved.mode, seen: saved.seen.filter(id => typeof id === 'string') };
        } else {
          fallback = { mode: 'off', seen: [] };
        }
      } catch {
        persistent = false;
      }
    }
    return fallback;
  }
  function save(mode, seen) {
    fallback = { mode, seen };
    if (persistent) {
      try {
        storage().setItem(TUTORIAL_KEY, JSON.stringify(fallback));
      } catch {
        persistent = false;
      }
    }
  }
  return {
    read,
    get persistent() { return persistent; },
    enable: () => save('active', read().seen),
    skip: () => save('skipped', read().seen),
    reset: () => save('active', []),
    resetHints(steps) {
      const { seen } = read();
      const ids = new Set(steps.map(step => step.id));
      save('active', seen.filter(id => !ids.has(id)));
    },
    complete(id) {
      const { mode, seen } = read();
      save(mode, [...new Set([...seen, id])]);
    }
  };
}

export function nextHint(steps, progress) {
  return progress.mode === 'active' ? steps.find(step => !progress.seen.includes(step.id)) : undefined;
}
