export function createEffects(saved = {}) {
  const ready = { ...saved };
  return {
    dispatch(trigger, time, effects, context) {
      for (const { id, trigger: event, cooldown, activate } of effects) {
        if (event !== trigger || (ready[id] ?? 0) > time + 1e-7 || !activate(context)) continue;
        if (cooldown) ready[id] = time + cooldown;
      }
    },
    save: () => ({ ...ready })
  };
}
